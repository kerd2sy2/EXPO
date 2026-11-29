import { toEnglishDigits } from '@shared/utils/plateUtils';

/**
 * Normalizes Arabic & Latin text for forgiving search:
 * - أ / إ / آ / ٱ -> ا
 * - ى / ئ -> ي
 * - ة -> ه
 * - ؤ -> و
 * - Removes Arabic diacritics (tashkeel) and tatweel (ـ)
 * - Converts Arabic-Indic digits (٠-٩) to English (0-9)
 */
export function normalizeArabicSearch(input: unknown): string {
  if (input === null || input === undefined) return '';
  return toEnglishDigits(String(input))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns true if every word in `query` matches anywhere across the provided fields,
 * ignoring Arabic hamza/alef/taa-marbuta/yaa/diacritic variations and digit scripts.
 */
export function matchesArabicSearch(
  query: string,
  ...fields: (string | number | null | undefined)[]
): boolean {
  const normQuery = normalizeArabicSearch(query);
  if (!normQuery) return true;

  const haystack = fields
    .map((f) => normalizeArabicSearch(f))
    .filter(Boolean)
    .join(' ');
  if (!haystack) return false;

  if (haystack.includes(normQuery)) return true;

  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.length > 1 && tokens.every((tok) => haystack.includes(tok));
}
