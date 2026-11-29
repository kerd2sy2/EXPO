import { toArabicDigits } from '../../../utils/plateUtils';
import { PlateResultData, FleetPlateEntry } from '../types/plateScanner.types';
import {
  cleanAndNormalizeOcrLetters,
  formatPlateLetters,
  parseArabicLetters,
} from './plateOcrMaps';
import {
  arePlateLettersCompatible,
  findExactFleetEntry,
  findFleetEntriesByDigits,
} from './plateFleetRegistry';

const NOISE_NUMBERS = new Set(['2024', '2025', '2026', '2027', '1000', '100']);

// Arabic letter combo signatures on Saudi motorcycle plates (preserves true letter order)
export const ARABIC_LETTER_COMBOS: Record<string, { en: string; ar: string }> = {
  'ر ع': { en: 'RA', ar: 'ر ع' },
  'ع ر': { en: 'RA', ar: 'ع ر' },
  'رع':  { en: 'RA', ar: 'ر ع' },
  'عر':  { en: 'RA', ar: 'ع ر' },
  'ط ب': { en: 'BT', ar: 'ط ب' },
  'ب ط': { en: 'BT', ar: 'ب ط' },
  'طب':  { en: 'BT', ar: 'ط ب' },
  'بط':  { en: 'BT', ar: 'ب ط' },
  'ا ح': { en: 'AJ', ar: 'ا ح' },
  'ح ا': { en: 'AJ', ar: 'ح ا' },
  'اح':  { en: 'AJ', ar: 'ا ح' },
  'حا':  { en: 'AJ', ar: 'ح ا' },
  'أ ح': { en: 'AJ', ar: 'أ ح' },
  'ح أ': { en: 'AJ', ar: 'ح أ' },
  'ا د': { en: 'AD', ar: 'ا د' },
  'د ا': { en: 'AD', ar: 'د ا' },
  'اد':  { en: 'AD', ar: 'ا د' },
  'دا':  { en: 'AD', ar: 'د ا' },
  'أ د': { en: 'AD', ar: 'أ د' },
  'د أ': { en: 'AD', ar: 'د أ' },
  'ع ب': { en: 'BE', ar: 'ع ب' },
  'ب ع': { en: 'BE', ar: 'ب ع' },
  'عب':  { en: 'BE', ar: 'ع ب' },
  'بع':  { en: 'BE', ar: 'ب ع' },
};

const toAsciiDigits = (raw: string): string =>
  raw.replace(/[٠-٩]/g, (w) => {
    const idx = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'].indexOf(w);
    return idx >= 0 ? String(idx) : w;
  });

/**
 * Extracts standalone 3-to-4 digit numeric tokens only (never matches substrings of longer numbers like phone numbers).
 */
export const extractStandalonePlateDigits = (textWithAsciiDigits: string): string[] => {
  const collapsed = textWithAsciiDigits.replace(/(?:^|\s)\d(?:\s+\d){2,3}(?=\s|$)/g, (m) =>
    ' ' + m.replace(/\s+/g, '')
  );
  const tokens = collapsed.split(/[^0-9A-Za-z]+/).filter(Boolean);
  const results: string[] = [];
  for (const tok of tokens) {
    if (/^\d{3,4}$/.test(tok) && !NOISE_NUMBERS.has(tok) && !results.includes(tok)) {
      results.push(tok);
    }
  }
  return results;
};

const buildPlateResultFromEntry = (entry: FleetPlateEntry): PlateResultData => {
  const { ar: formattedAr, en: formattedEn } = formatPlateLetters(entry.enLetters);
  const finalAr = entry.arLetters || formattedAr;
  const finalEn = formattedEn || entry.enLetters;
  return {
    digits: entry.enDigits,
    letters: finalAr || finalEn,
    full_plate: `${entry.enDigits} ${finalAr || finalEn}`.trim(),
    arabic_digits: entry.arDigits || toArabicDigits(entry.enDigits),
    arabic_letters: finalAr,
    english_letters: finalEn,
  };
};

// Detect if raw OCR text explicitly contains a 3-letter car plate sequence (e.g., "STA" or "S T A")
export const detectExplicitThreeLetterCarPlate = (rawText: string): string => {
  if (!rawText) return '';
  const textWithAsciiDigits = toAsciiDigits(rawText);
  const lines = textWithAsciiDigits.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    const cleanLine = line
      .replace(/KSA|SAUDI|ARABIA|السعودية|المملكة/gi, ' ')
      .replace(/\b\d+\b/g, ' ')
      .trim();
    const tokens = cleanLine.split(/\s+/).filter(Boolean);
    let lineLetters = '';
    for (const tok of tokens) {
      if (/^\d+$/.test(tok)) continue;
      lineLetters += cleanAndNormalizeOcrLetters(tok, true);
    }
    if (lineLetters.length === 3 && !['KSA'].includes(lineLetters)) {
      return lineLetters;
    }
  }
  return '';
};

// Clean OCR text by stripping vertical/horizontal country identifier: "السعودية", "K S A", "KSA"
export const cleanOcrTextOfCountryStrip = (text: string): string => {
  if (!text) return '';
  let str = text
    .replace(/السعودية|المملكة|العربية|SAUDI|ARABIA/gi, ' ')
    .replace(/\bK\.?S\.?A\.?\b/gi, ' ')
    .replace(/\bK\s+S\s+A\b/gi, ' ');

  const rawLines = str
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((line) => {
      const upper = line.toUpperCase();
      if (!upper) return false;
      if (['K', 'S', 'A', 'KSA', 'K S A', 'KS', 'SA'].includes(upper)) return false;
      return true;
    });

  return rawLines
    .map((l) =>
      l
        .replace(/(\b[A-Z]{2})\s+K$/i, '$1')
        .replace(/(\b[A-Z]{2})K$/i, '$1')
        .replace(/([\u0621-\u064A]{2})\s+ك$/i, '$1')
        .replace(/([\u0621-\u064A]{2})ك$/i, '$1')
    )
    .join('\n');
};

// Extract candidate Latin plate letters strictly from short tokens (avoiding normal 4+ letter English words)
export const extractCandidatePlateLetters = (cleanedText: string): string => {
  const ascii = toAsciiDigits(cleanedText);
  const lines = ascii.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  const isCar = detectExplicitThreeLetterCarPlate(cleanedText).length === 3;
  const maxLen = isCar ? 3 : 2;

  for (const line of lines) {
    const tokens = line
      .replace(/\b\d+\b/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) continue;

    // Skip lines made of ordinary 4+ char English words (e.g. "SAID GATE", "Phone")
    const hasLongWord = tokens.some((tok) => /^[A-Za-z]{4,}$/.test(tok) && !/^[A-Za-z]{2}K$/i.test(tok));
    if (hasLongWord) continue;

    let collected = '';
    for (const tok of tokens) {
      collected += cleanAndNormalizeOcrLetters(tok, isCar);
    }
    if (collected.length >= maxLen) {
      const cand = collected.slice(0, maxLen);
      if (!['KS', 'SA', 'KA', 'KSA'].includes(cand)) {
        return cand;
      }
    }
  }

  for (const combo in ARABIC_LETTER_COMBOS) {
    if (cleanedText.includes(combo)) {
      return ARABIC_LETTER_COMBOS[combo].en;
    }
  }

  const arParsed = parseArabicLetters(cleanedText);
  if (arParsed.length >= 2) {
    return arParsed.slice(0, maxLen);
  }

  return '';
};

// Disambiguate Old Classic Saudi Motorcycle Plates (3 digits + "ر ع")
export const matchOldSaudiMotorcyclePlate = (
  rawText: string,
  textWithAsciiDigits: string
): PlateResultData | null => {
  if (!rawText) return null;

  const digitCandidates = extractStandalonePlateDigits(textWithAsciiDigits);
  if (digitCandidates.some((d) => d.length === 4)) {
    return null;
  }

  const oldFleetDigits = new Set(['602', '603', '605', '608', '651', '652', '653', '654']);
  const hasSaudiHeading = /السعودية|سعودية|المملكة/i.test(rawText);
  const hasRaCombo = /ر\s*ع|ع\s*ر|رع|عر/i.test(rawText) || /\bR\s*A\b/i.test(rawText);

  if (!hasSaudiHeading && !hasRaCombo) {
    return null;
  }

  for (const dig of digitCandidates) {
    if (oldFleetDigits.has(dig)) {
      const entries = findFleetEntriesByDigits(dig);
      if (entries[0]) return buildPlateResultFromEntry(entries[0]);
      const arDig = toArabicDigits(dig);
      return {
        digits: dig,
        letters: 'ر ع',
        full_plate: `${dig} ر ع`,
        arabic_digits: arDig,
        arabic_letters: 'ر ع',
        english_letters: 'R A',
      };
    }
  }

  return null;
};

// Helper to parse assigned motorcycle string e.g. "6541 ا د", "6541 AD", "6541"
export const parseAssignedPlateInfo = (
  assignedStr?: string
): { digits: string; arLetters: string; enLetters: string } | null => {
  if (!assignedStr || typeof assignedStr !== 'string') return null;
  const clean = assignedStr.trim();
  if (!clean) return null;

  const digitCandidates = extractStandalonePlateDigits(toAsciiDigits(clean));
  const digits = digitCandidates[0] || '';
  if (!digits) return null;

  let enLetters = '';
  let arLetters = '';

  const rawLatin = clean.replace(/[^a-zA-Z]/g, '').toUpperCase();
  if (rawLatin.length >= 2) {
    enLetters = rawLatin.slice(0, 3);
    arLetters = formatPlateLetters(enLetters).ar;
  } else {
    const parsedAr = parseArabicLetters(clean);
    if (parsedAr.length >= 2) {
      enLetters = parsedAr.slice(0, 3);
      arLetters = clean.replace(/[0-9٠-٩]/g, '').replace(/\s+/g, ' ').trim() || formatPlateLetters(enLetters).ar;
    }
  }

  return { digits, arLetters, enLetters };
};

// Strict fleet matching: matches exact standalone digits AND verified letters (no digit-only guessing or prefix overrides)
export const findBestFleetPlateMatch = (
  rawText: string,
  assignedPlate?: string
): PlateResultData | null => {
  if (!rawText || typeof rawText !== 'string' || rawText.trim().length === 0) return null;

  const cleanedText = cleanOcrTextOfCountryStrip(rawText);
  const textWithAsciiDigits = toAsciiDigits(cleanedText);
  const digitCandidates = extractStandalonePlateDigits(textWithAsciiDigits);
  const scannedLetters = extractCandidatePlateLetters(cleanedText);

  // Priority 0: Verify against assigned plate ONLY when exact digits appear AND letters do not contradict it
  const assignedInfo = parseAssignedPlateInfo(assignedPlate);
  if (assignedInfo && digitCandidates.includes(assignedInfo.digits)) {
    const lettersMatchOrAbsent =
      !scannedLetters ||
      !assignedInfo.enLetters ||
      arePlateLettersCompatible(scannedLetters, assignedInfo.enLetters);

    if (lettersMatchOrAbsent && (scannedLetters || assignedInfo.enLetters)) {
      const targetEn = scannedLetters || assignedInfo.enLetters;
      const exactAssigned = findExactFleetEntry(assignedInfo.digits, targetEn);
      if (exactAssigned) {
        return buildPlateResultFromEntry(exactAssigned);
      }
      const { ar: fAr, en: fEn } = formatPlateLetters(targetEn);
      const finalAr = assignedInfo.arLetters || fAr;
      return {
        digits: assignedInfo.digits,
        letters: finalAr || fEn,
        full_plate: `${assignedInfo.digits} ${finalAr || fEn}`.trim(),
        arabic_digits: toArabicDigits(assignedInfo.digits),
        arabic_letters: finalAr,
        english_letters: fEn || targetEn,
      };
    }
  }

  // Check 1: Exact match in fleet registry requiring BOTH standalone digits AND matching letters
  if (scannedLetters) {
    for (const dig of digitCandidates) {
      const exactEntry = findExactFleetEntry(dig, scannedLetters);
      if (exactEntry) {
        return buildPlateResultFromEntry(exactEntry);
      }
    }
  }

  // Check 2: Old classic 3-digit motorcycle plates (only with Saudi header or R A marker)
  return matchOldSaudiMotorcyclePlate(cleanedText, textWithAsciiDigits);
};
