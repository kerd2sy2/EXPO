import { toArabicDigits } from '../../../utils/plateUtils';
import { PlateResultData } from '../types/plateScanner.types';
import {
  cleanAndNormalizeOcrLetters,
  parseArabicLetters,
  formatPlateLetters,
} from './plateOcrMaps';
import {
  ARABIC_LETTER_COMBOS,
  cleanOcrTextOfCountryStrip,
  extractCandidatePlateLetters,
  extractStandalonePlateDigits,
  findBestFleetPlateMatch,
} from './plateFleetMatcher';

const NOISE_LINES_RE = /KSA|SAUDI|ARABIA|السعودية|المملكة|العربية|KM|PHONE|GATE/gi;

// Flexible Character-by-Character Plate Parser for Google ML Kit (Supports 2-letter Motorcycle & 3-letter Car plates)
export const parseMLKitPlateText = (text: string, assignedPlate?: string): PlateResultData | null => {
  if (!text || typeof text !== 'string' || text.trim().length === 0) return null;

  const cleanedText = cleanOcrTextOfCountryStrip(text);

  // 1. Check Fleet Database strictly (digits + letters required)
  const fleetMatch = findBestFleetPlateMatch(cleanedText, assignedPlate);
  if (fleetMatch) {
    return fleetMatch;
  }

  // 2. Convert Arabic numerals to ASCII 0-9 and extract standalone 4-digit or 3-digit tokens only
  const textWithAsciiDigits = cleanedText.replace(/[٠-٩]/g, (w) => {
    const ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return `${ar.indexOf(w)}`;
  });

  const digitCandidates = extractStandalonePlateDigits(textWithAsciiDigits);
  const fourDigitCand = digitCandidates.find((d) => d.length === 4);
  const threeDigitCand = digitCandidates.find((d) => d.length === 3);
  const detectedDigits = fourDigitCand || threeDigitCand || '';

  if (!detectedDigits || detectedDigits.length < 3) {
    return null;
  }

  const isCar = detectedDigits === '2459' || /\bS\s*T\s*A\b|س\s*ط\s*ا/i.test(cleanedText);
  const requiredLettersCount = isCar ? 3 : 2;
  const lines = textWithAsciiDigits.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);

  let detectedEnLetters = '';

  // Priority 1: Explicit 2-letter Arabic plate combos
  for (const combo in ARABIC_LETTER_COMBOS) {
    if (cleanedText.includes(combo)) {
      detectedEnLetters = ARABIC_LETTER_COMBOS[combo].en;
      break;
    }
  }

  // Priority 2: Lines containing the detected digits (e.g. "6547 A D")
  if (!detectedEnLetters || detectedEnLetters.length < requiredLettersCount) {
    for (const line of lines) {
      const cleanLine = line.replace(NOISE_LINES_RE, ' ').trim();
      if (cleanLine.includes(detectedDigits)) {
        const remainder = cleanLine.replace(detectedDigits, ' ').trim();
        const tokens = remainder.split(/\s+/).filter(Boolean);
        const hasLongWord = tokens.some((tok) => /^[A-Za-z]{4,}$/.test(tok) && !/^[A-Za-z]{2}K$/i.test(tok));
        if (hasLongWord) continue;

        let lineCollected = '';
        for (const tok of tokens) {
          lineCollected += cleanAndNormalizeOcrLetters(tok, isCar);
        }
        if (lineCollected.length >= requiredLettersCount) {
          const cand = lineCollected.slice(0, requiredLettersCount);
          if (!['KS', 'SA', 'KA', 'KSA'].includes(cand)) {
            detectedEnLetters = cand;
            break;
          }
        }
      }
    }
  }

  // Priority 3: Strictly extract plate letter tokens from clean lines (rejects ordinary 4+ letter words)
  if (!detectedEnLetters || detectedEnLetters.length < requiredLettersCount) {
    const candidate = extractCandidatePlateLetters(cleanedText);
    if (candidate.length >= requiredLettersCount) {
      detectedEnLetters = candidate.slice(0, requiredLettersCount);
    }
  }

  // Priority 4: Arabic character fallback
  if (!detectedEnLetters || detectedEnLetters.length < requiredLettersCount) {
    const arParsed = parseArabicLetters(cleanedText);
    if (arParsed.length >= requiredLettersCount) {
      detectedEnLetters = arParsed.slice(0, requiredLettersCount);
    }
  }

  if (!detectedEnLetters || detectedEnLetters.length < requiredLettersCount) {
    return null;
  }

  detectedEnLetters = detectedEnLetters.slice(0, requiredLettersCount);
  if (['KS', 'SA', 'KA', 'KSA'].includes(detectedEnLetters)) {
    return null;
  }

  const { ar: formattedAr, en: formattedEn } = formatPlateLetters(detectedEnLetters);
  if (!formattedAr || !formattedEn) {
    return null;
  }

  // Do NOT auto-register unconfirmed OCR guesses into FLEET_PLATES_REGISTRY
  return {
    digits: detectedDigits,
    letters: formattedAr,
    full_plate: `${detectedDigits} ${formattedAr}`.trim(),
    arabic_digits: toArabicDigits(detectedDigits),
    arabic_letters: formattedAr,
    english_letters: formattedEn,
  };
};
