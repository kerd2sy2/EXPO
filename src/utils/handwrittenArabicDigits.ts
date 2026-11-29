/**
 * Organic handwritten Eastern Arabic-Indic digit SVG strokes (12x18 viewBox per digit).
 * Uses only M, L, C commands for 100% compatibility with both react-native-svg and pdf-lib.
 */
export const HANDWRITTEN_ARABIC_DIGIT_PATHS: Record<string, string[]> = {
  // ٠ (dot)
  '0': ['M 5.5 9.2 C 6.4 8.6 7.3 9.4 6.5 10.3 C 5.8 10.9 4.9 10.0 5.5 9.2'],
  // ١ (slight natural pen slant)
  '1': ['M 5.6 2.5 C 6.0 6.8 6.4 11.4 6.8 15.6'],
  // ٢ (natural Arabic 2 with soft hook & slant down)
  '2': ['M 8.8 3.6 C 7.2 5.4 5.2 6.0 3.8 4.4 C 4.4 8.4 5.1 12.2 5.6 15.6'],
  // ٣ (natural Arabic 3 with two soft scallops & stem)
  '3': [
    'M 9.8 3.6 C 8.8 5.6 7.5 5.6 6.8 4.0 C 6.0 5.8 4.7 5.8 3.6 4.0 C 4.2 8.2 4.8 12.2 5.3 15.6',
  ],
  // ٤ (natural handwritten 4)
  '4': ['M 8.6 3.5 C 5.8 4.6 4.4 6.8 6.6 8.2 C 4.2 9.8 4.6 13.0 8.8 14.8'],
  // ٥ (handwritten teardrop / loop)
  '5': [
    'M 6.2 4.2 C 8.8 4.6 9.6 8.4 8.2 12.2 C 6.8 15.0 3.4 14.2 3.0 10.6 C 2.7 7.4 4.2 4.6 6.2 4.2',
  ],
  // ٦ (handwritten 6: short top stroke then slant down-right)
  '6': ['M 3.2 4.6 C 5.4 3.4 7.6 3.6 8.6 4.6 C 8.2 8.4 7.6 12.2 7.2 15.6'],
  // ٧ (handwritten V)
  '7': ['M 2.8 4.2 C 4.2 8.6 5.4 12.4 6.4 15.2 C 7.6 11.8 8.8 8.0 9.8 3.8'],
  // ٨ (handwritten inverted V)
  '8': ['M 2.8 15.0 C 4.0 10.8 5.2 7.2 6.2 4.0 C 7.4 7.4 8.6 11.2 9.8 15.2'],
  // ٩ (handwritten 9: small loop + stem down)
  '9': [
    'M 8.2 6.2 C 7.8 3.8 4.6 3.6 4.0 5.8 C 3.5 7.8 5.6 9.0 7.8 7.6 C 8.2 10.4 8.4 13.2 8.0 15.8',
  ],
};

export const DIGIT_CELL_W = 10.5;
export const DIGIT_CELL_H = 18;
export const DIGIT_GAP = 1.2;

export function getHandwrittenDigitsLayout(rawNum: string): {
  digits: Array<{ char: string; offsetX: number; paths: string[] }>;
  totalWidth: number;
  height: number;
} {
  const clean = String(rawNum || '').replace(/[^0-9]/g, '');
  const chars = clean.split('');
  const digits = chars.map((ch, idx) => ({
    char: ch,
    offsetX: idx * (DIGIT_CELL_W + DIGIT_GAP),
    paths: HANDWRITTEN_ARABIC_DIGIT_PATHS[ch] || [],
  }));
  const totalWidth =
    chars.length > 0 ? chars.length * DIGIT_CELL_W + (chars.length - 1) * DIGIT_GAP : 0;
  return { digits, totalWidth, height: DIGIT_CELL_H };
}

export function buildHandwrittenDigitsSvgUri(
  rawNum: string,
  strokeColor = 'rgba(33,33,33,0.74)'
): { uri: string; width: number; height: number } | null {
  const { digits, totalWidth, height } = getHandwrittenDigitsLayout(rawNum);
  if (digits.length === 0 || totalWidth <= 0) return null;

  const groups = digits
    .map((d) => {
      const pathEls = d.paths
        .map(
          (p) =>
            `<path d="${p}" fill="none" stroke="${strokeColor}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`
        )
        .join('');
      return `<g transform="translate(${d.offsetX},0)">${pathEls}</g>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height}">${groups}</svg>`;
  return {
    uri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    width: totalWidth,
    height,
  };
}
