import { toArabicDigits } from '../../../utils/plateUtils';
import { FleetPlateEntry } from '../types/plateScanner.types';
import { formatPlateLetters, parseArabicLetters } from './plateOcrMaps';

export const FLEET_PLATES_REGISTRY: Record<string, FleetPlateEntry> = {};
export const FLEET_PLATES_BY_DIGITS: Record<string, FleetPlateEntry[]> = {};

const normalizeLettersKey = (letters?: string): string =>
  (letters || '').replace(/[^a-zA-Z]/g, '').toUpperCase();

/**
 * Compares two Latin plate letter sequences (allows exact match, or reversed 2-letter order for RTL/LTR plates).
 */
export const arePlateLettersCompatible = (a?: string, b?: string): boolean => {
  const normA = normalizeLettersKey(a);
  const normB = normalizeLettersKey(b);
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  if (normA.length === 2 && normB.length === 2) {
    return normA[0] === normB[1] && normA[1] === normB[0];
  }
  return false;
};

// Load Motorcycle Fleet Database dynamically from license_plates_dataset.json
let datasetPlates: any[] = [];
try {
  datasetPlates = require('../../../../assets/data/license_plates_dataset.json');
} catch {
  datasetPlates = [];
}

for (const it of datasetPlates) {
  const enDigits = String(it.plate_english?.numbers || it.plate_arabic?.numbers || '').trim();
  const arDigits = String(it.plate_arabic?.numbers || '').trim();
  const rawArLetters = String(it.plate_arabic?.letters || '').trim();
  let enLetters = normalizeLettersKey(it.plate_english?.letters);

  if (!enLetters && rawArLetters) {
    enLetters = parseArabicLetters(rawArLetters);
  }

  if (enDigits && enLetters) {
    const formatted = formatPlateLetters(enLetters);
    const entry: FleetPlateEntry = {
      enDigits,
      arDigits: arDigits || toArabicDigits(enDigits),
      enLetters,
      arLetters: rawArLetters || formatted.ar,
    };

    FLEET_PLATES_REGISTRY[enDigits] = entry;
    if (!FLEET_PLATES_BY_DIGITS[enDigits]) {
      FLEET_PLATES_BY_DIGITS[enDigits] = [];
    }
    const alreadyExists = FLEET_PLATES_BY_DIGITS[enDigits].some(
      (e) => e.enLetters === entry.enLetters
    );
    if (!alreadyExists) {
      FLEET_PLATES_BY_DIGITS[enDigits].push(entry);
    }
  }
}

export const findFleetEntriesByDigits = (digits: string): FleetPlateEntry[] =>
  FLEET_PLATES_BY_DIGITS[String(digits || '').trim()] || [];

const ALL_FLEET_PLATES_LIST: FleetPlateEntry[] = Object.values(FLEET_PLATES_BY_DIGITS).flat();

const ARABIC_DIGIT_CHARS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

const normalizeSearchQuery = (raw: string): string =>
  (raw || '')
    .replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGIT_CHARS.indexOf(ch)))
    .replace(/[أإآ]/g, 'ا')
    .replace(/\s+/g, '')
    .toUpperCase();

/**
 * Searches all fleet motorcycle plates by Arabic/English letters or digits (works offline if camera fails).
 */
export const searchFleetPlates = (query: string, limit: number = 30): FleetPlateEntry[] => {
  const clean = normalizeSearchQuery(query);
  if (!clean) {
    return ALL_FLEET_PLATES_LIST.slice(0, limit);
  }

  const results: FleetPlateEntry[] = [];
  for (const entry of ALL_FLEET_PLATES_LIST) {
    const enDigits = entry.enDigits;
    const enLetters = entry.enLetters.toUpperCase();
    const arLettersNoSpace = entry.arLetters.replace(/[أإآ]/g, 'ا').replace(/\s+/g, '');
    const arLettersReversed = arLettersNoSpace.split('').reverse().join('');
    const enLettersReversed = enLetters.split('').reverse().join('');

    const matches =
      enDigits.includes(clean) ||
      enLetters.includes(clean) ||
      enLettersReversed.includes(clean) ||
      arLettersNoSpace.includes(clean) ||
      arLettersReversed.includes(clean) ||
      `${enDigits}${enLetters}`.includes(clean) ||
      `${enDigits}${arLettersNoSpace}`.includes(clean);

    if (matches) {
      results.push(entry);
      if (results.length >= limit) break;
    }
  }
  return results;
};

/**
 * Finds a fleet entry ONLY when both digits and letters match (prevents digit collisions like 7038 AJ vs 7038 BE).
 */
export const findExactFleetEntry = (
  digits: string,
  enLetters?: string
): FleetPlateEntry | null => {
  const entries = findFleetEntriesByDigits(digits);
  if (entries.length === 0) return null;

  const normLetters = normalizeLettersKey(enLetters);
  if (!normLetters) return null;

  const exact = entries.find((e) => e.enLetters === normLetters);
  if (exact) return exact;

  return entries.find((e) => arePlateLettersCompatible(e.enLetters, normLetters)) || null;
};

// Registers a confirmed vehicle into the runtime registry (never call on unconfirmed OCR guesses)
export const registerVehicleInLocalFleet = (digits: string, letters: string) => {
  if (!digits) return;
  const cleanDigits = String(digits).trim();
  const normEn = normalizeLettersKey(letters);
  if (!cleanDigits || !normEn) return;

  const { ar: formattedAr } = formatPlateLetters(normEn);
  const entry: FleetPlateEntry = {
    enDigits: cleanDigits,
    arDigits: toArabicDigits(cleanDigits),
    enLetters: normEn,
    arLetters: formattedAr || letters,
  };

  FLEET_PLATES_REGISTRY[cleanDigits] = entry;
  if (!FLEET_PLATES_BY_DIGITS[cleanDigits]) {
    FLEET_PLATES_BY_DIGITS[cleanDigits] = [];
  }
  if (!FLEET_PLATES_BY_DIGITS[cleanDigits].some((e) => e.enLetters === entry.enLetters)) {
    FLEET_PLATES_BY_DIGITS[cleanDigits].push(entry);
  }
};

// Calculate OCR similarity score strictly on numeric-dominant tokens to avoid word hallucinations
export function getOcrSimilarityScore(ocrCandidate: string, targetDigits: string): number {
  if (ocrCandidate === targetDigits) return 1.0;
  if (!ocrCandidate || !targetDigits) return 0.0;

  // Guard: require at least 50% real digits in the raw OCR token so plain words like "SAID"/"GATE" return 0
  const rawDigitCount = (ocrCandidate.match(/[0-9]/g) || []).length;
  if (rawDigitCount * 2 < ocrCandidate.length || rawDigitCount < 2) {
    return 0.0;
  }

  const normalizeOcrDigits = (s: string) =>
    s.toUpperCase()
      .replace(/S/g, '5')
      .replace(/B/g, '8')
      .replace(/[ODQ]/g, '0')
      .replace(/Z/g, '2')
      .replace(/[IL|T]/g, '1')
      .replace(/A/g, '4')
      .replace(/G/g, '6')
      .replace(/[^0-9]/g, '');

  const normCand = normalizeOcrDigits(ocrCandidate);
  const normTarget = normalizeOcrDigits(targetDigits);

  if (normCand === normTarget && normCand.length >= 3) return 0.96;
  if (!normCand || !normTarget) return 0.0;

  const m = normCand.length;
  const n = normTarget.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = normCand[i - 1] === normTarget[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }

  const dist = dp[m][n];
  const maxLen = Math.max(m, n);
  return maxLen === 0 ? 1.0 : Math.max(0, 1.0 - dist / maxLen);
}
