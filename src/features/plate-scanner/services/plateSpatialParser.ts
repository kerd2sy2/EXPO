import { toArabicDigits } from '../../../utils/plateUtils';
import { PlateResultData } from '../types/plateScanner.types';
import {
  cleanAndNormalizeOcrLetters,
  formatPlateLetters,
  parseArabicLetters,
} from './plateOcrMaps';
import {
  findExactFleetEntry,
  findFleetEntriesByDigits,
  getOcrSimilarityScore,
  FLEET_PLATES_BY_DIGITS,
} from './plateFleetRegistry';

interface SpatialBox {
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  right: number;
  bottom: number;
}

const KSA_STRIP_TOKENS = new Set(['K', 'S', 'A', 'KSA', 'KS', 'SA', 'SAUDI', 'السعودية']);
const NOISE_WORDS = /^(BOXER|LUMAX|TOP|DOT|HONDA|BAJAJ|SUZUKI|YAMAHA|HERO|TVS)$/i;

const toAsciiDigits = (s: string): string =>
  (s || '').replace(/[٠-٩]/g, (w) => {
    const idx = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'].indexOf(w);
    return idx >= 0 ? String(idx) : w;
  });

/**
 * Extracts spatial text boxes (lines and elements) with valid bounding frames from Google ML Kit output.
 */
const extractSpatialBoxes = (mlkResult: any): SpatialBox[] => {
  const boxes: SpatialBox[] = [];
  const blocks = Array.isArray(mlkResult?.blocks) ? mlkResult.blocks : [];

  for (const block of blocks) {
    const lines = Array.isArray(block?.lines) ? block.lines : [];
    for (const line of lines) {
      const elements = Array.isArray(line?.elements) && line.elements.length > 0 ? line.elements : [line];
      for (const el of elements) {
        const rawText = String(el?.text || '').trim();
        const frame = el?.frame || el?.boundingBox;
        if (!rawText || !frame) continue;
        const left = Number(frame.left ?? frame.x ?? 0);
        const top = Number(frame.top ?? frame.y ?? 0);
        const width = Number(frame.width ?? 0);
        const height = Number(frame.height ?? 0);
        if (width <= 2 || height <= 2) continue;

        boxes.push({
          text: rawText,
          left,
          top,
          width,
          height,
          cx: left + width / 2,
          cy: top + height / 2,
          right: left + width,
          bottom: top + height,
        });
      }
    }
  }
  return boxes;
};

/**
 * Normalizes a digit-box token (e.g. "8045", "804S", "7O30") strictly within the Bottom-Left digits box.
 */
const extractDigitsFromAnchorBox = (raw: string): string => {
  const ascii = toAsciiDigits(raw).trim();
  if (/^\d{3,4}$/.test(ascii)) return ascii;

  const onlyDigits = ascii.replace(/[^0-9]/g, '');
  if (onlyDigits.length >= 3 && onlyDigits.length <= 4 && ascii.length <= 5) {
    return onlyDigits;
  }

  // Tolerate 1 OCR confusion inside a 4-char numeric-dominant token (e.g. "8O45" -> "8045")
  if (ascii.length >= 3 && ascii.length <= 4 && (ascii.match(/[0-9]/g) || []).length >= 2) {
    const fixed = ascii
      .toUpperCase()
      .replace(/[ODQ]/g, '0')
      .replace(/[IL|]/g, '1')
      .replace(/Z/g, '2')
      .replace(/S/g, '5')
      .replace(/B/g, '8')
      .replace(/[^0-9]/g, '');
    if (fixed.length >= 3 && fixed.length <= 4) return fixed;
  }
  return '';
};

/**
 * Resolves a spatial digit+letter pair against the fleet registry or returns the verified Saudi plate.
 */
const buildSpatialPlateResult = (
  digits: string,
  enLetters: string,
  arLettersHint: string
): PlateResultData | null => {
  const cleanEn = enLetters.replace(/[^A-Z]/g, '').toUpperCase();
  if (!digits || digits.length < 3 || digits.length > 4) return null;

  // 1. Exact fleet match (digits + letters)
  if (cleanEn.length >= 2) {
    const exact = findExactFleetEntry(digits, cleanEn.slice(0, 3));
    if (exact) {
      const { ar: fmtAr, en: fmtEn } = formatPlateLetters(exact.enLetters);
      return {
        digits: exact.enDigits,
        letters: exact.arLetters || fmtAr,
        full_plate: `${exact.enDigits} ${exact.arLetters || fmtAr}`.trim(),
        arabic_digits: exact.arDigits || toArabicDigits(exact.enDigits),
        arabic_letters: exact.arLetters || fmtAr,
        english_letters: fmtEn || exact.enLetters,
      };
    }
  }

  // 2. Fuzzy 1-digit recovery ONLY when letters match a known fleet entry (e.g. bolt/crack on 1 digit)
  if (cleanEn.length >= 2) {
    let bestEntry = null;
    let bestScore = 0;
    for (const [fleetDigits, entries] of Object.entries(FLEET_PLATES_BY_DIGITS)) {
      if (fleetDigits.length !== digits.length) continue;
      const score = getOcrSimilarityScore(digits, fleetDigits);
      if (score >= 0.74) {
        const letterHit = entries.find(
          (e) => e.enLetters === cleanEn.slice(0, e.enLetters.length)
        );
        if (letterHit && score > bestScore) {
          bestScore = score;
          bestEntry = letterHit;
        }
      }
    }
    if (bestEntry) {
      const { ar: fmtAr, en: fmtEn } = formatPlateLetters(bestEntry.enLetters);
      return {
        digits: bestEntry.enDigits,
        letters: bestEntry.arLetters || fmtAr,
        full_plate: `${bestEntry.enDigits} ${bestEntry.arLetters || fmtAr}`.trim(),
        arabic_digits: bestEntry.arDigits || toArabicDigits(bestEntry.enDigits),
        arabic_letters: bestEntry.arLetters || fmtAr,
        english_letters: fmtEn || bestEntry.enLetters,
      };
    }
  }

  // 3. Unique fleet entry for exact digits when bottom-right letters were partially obscured
  const digitEntries = findFleetEntriesByDigits(digits);
  if (digitEntries.length === 1 && (cleanEn.length >= 1 || arLettersHint.length >= 1)) {
    const single = digitEntries[0];
    const { ar: fmtAr, en: fmtEn } = formatPlateLetters(single.enLetters);
    return {
      digits: single.enDigits,
      letters: single.arLetters || fmtAr,
      full_plate: `${single.enDigits} ${single.arLetters || fmtAr}`.trim(),
      arabic_digits: single.arDigits || toArabicDigits(single.enDigits),
      arabic_letters: single.arLetters || fmtAr,
      english_letters: fmtEn || single.enLetters,
    };
  }

  // 4. General Saudi motorcycle/car plate (not yet in local fleet dataset)
  const isCar = digits === '2459' || cleanEn.length === 3;
  const reqLen = isCar ? 3 : 2;
  if (cleanEn.length >= reqLen) {
    const finalEnRaw = cleanEn.slice(0, reqLen);
    if (['KS', 'SA', 'KA', 'KSA'].includes(finalEnRaw)) return null;
    const { ar: fmtAr, en: fmtEn } = formatPlateLetters(finalEnRaw);
    if (fmtAr && fmtEn) {
      return {
        digits,
        letters: fmtAr,
        full_plate: `${digits} ${fmtAr}`.trim(),
        arabic_digits: toArabicDigits(digits),
        arabic_letters: fmtAr,
        english_letters: fmtEn,
      };
    }
  }

  return null;
};

/**
 * Geometry-aware Saudi Motorcycle Plate Parser using Google ML Kit bounding boxes:
 * - Bottom-Left Quadrant: English Digits (anchor for plate scale & baseline)
 * - Bottom-Right Quadrant: English Letters (same row, right of digits, similar height)
 * - Top-Right Quadrant: Arabic Letters (backup directly above English letters)
 * - Far-Right Vertical Strip ("السعودية" + "K S A"): Explicitly excluded by X position & vertical stacking
 */
export const parseMLKitSpatialPlate = (mlkResult: any): PlateResultData | null => {
  const boxes = extractSpatialBoxes(mlkResult);
  if (boxes.length === 0) return null;

  // Find candidate Bottom-Left English digit boxes, prioritizing largest/tallest font height (ignores tiny reflector text like "02 3232")
  const digitAnchors: Array<{ box: SpatialBox; digits: string }> = [];
  for (const box of boxes) {
    if (NOISE_WORDS.test(box.text)) continue;
    const digits = extractDigitsFromAnchorBox(box.text);
    if (digits.length >= 3 && digits.length <= 4) {
      digitAnchors.push({ box, digits });
    }
  }

  if (digitAnchors.length === 0) return null;

  // Sort by font height descending so the big bold plate digits beat small tail-light/reflector numbers
  digitAnchors.sort((a, b) => b.box.height - a.box.height);

  for (const { box: dBox, digits } of digitAnchors) {
    // Bottom-Right English Letters zone: immediately to the right of digits, same horizontal baseline, big font height
    const rightLetterBoxes = boxes
      .filter((b) => {
        if (b === dBox || NOISE_WORDS.test(b.text)) return false;
        const upper = b.text.toUpperCase();
        // Exclude right-hand KSA vertical strip (smaller font height or far right beyond letters box)
        if (KSA_STRIP_TOKENS.has(upper) && b.height < dBox.height * 0.65) return false;
        const isToTheRight = b.left >= dBox.right - dBox.height * 0.25 && b.left <= dBox.right + dBox.width * 1.15;
        const sameHorizontalRow = Math.abs(b.cy - dBox.cy) <= dBox.height * 0.65;
        const similarBigHeight = b.height >= dBox.height * 0.52;
        return isToTheRight && sameHorizontalRow && similarBigHeight;
      })
      .sort((a, b) => a.left - b.left);

    let collectedEn = '';
    for (const lb of rightLetterBoxes) {
      const cleaned = cleanAndNormalizeOcrLetters(lb.text, digits === '2459');
      if (cleaned) {
        collectedEn += cleaned;
      }
    }

    // Top-Right Arabic Letters zone (backup directly above the Bottom-Right English letters)
    const topRightArBoxes = boxes
      .filter((b) => {
        const isAbove = b.cy < dBox.top && b.cy >= dBox.top - dBox.height * 1.5;
        const isRightSide = b.cx >= dBox.right - dBox.height * 0.2 && b.cx <= dBox.right + dBox.width * 1.15;
        return isAbove && isRightSide && /[\u0621-\u064A]/.test(b.text);
      })
      .sort((a, b) => b.left - a.left);

    const arHint = topRightArBoxes.map((b) => b.text).join(' ');
    if (collectedEn.length < 2 && arHint) {
      const parsedFromAr = parseArabicLetters(arHint);
      if (parsedFromAr.length >= 2) {
        collectedEn = parsedFromAr;
      }
    }

    const result = buildSpatialPlateResult(digits, collectedEn, arHint);
    if (result) {
      return result;
    }
  }

  return null;
};
