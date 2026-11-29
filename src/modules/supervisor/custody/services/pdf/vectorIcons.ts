import { PDFPage, rgb } from 'pdf-lib';

const ICON_INK = rgb(0.13, 0.13, 0.13); // #212121

// Clean 24x24 SVG paths using only M, L, C, Z commands for 100% pdf-lib compatibility
const ICON_PATHS: Record<string, string[]> = {
  // Flame (fuel)
  fuel: [
    'M 12 2 C 12 2 7 7.5 7 13.5 C 7 16.8 9.2 19.5 12 19.5 C 14.8 19.5 17 16.8 17 13.5 C 17 10.2 14.8 6.5 12 2 Z',
    'M 12 11.5 C 10.6 13 10 14.5 10 15.8 C 10 17.1 10.9 18 12 18 C 13.1 18 14 17.1 14 15.8 C 14 14.5 13.4 13 12 11.5 Z',
  ],
  // Wifi (internet_advance)
  internet_advance: [
    'M 3.5 9.5 C 8 5.2 16 5.2 20.5 9.5',
    'M 6.5 13 C 9.5 10.2 14.5 10.2 17.5 13',
    'M 9.5 16.2 C 11 14.8 13 14.8 14.5 16.2',
    'M 12 19.5 C 12.6 19.5 13 19.1 13 18.5 C 13 17.9 12.6 17.5 12 17.5 C 11.4 17.5 11 17.9 11 18.5 C 11 19.1 11.4 19.5 12 19.5 Z',
  ],
  // Wallet (advance)
  advance: [
    'M 4 7 L 19 7 C 20.1 7 21 7.9 21 9 L 21 17 C 21 18.1 20.1 19 19 19 L 4 19 C 2.9 19 2 18.1 2 17 L 2 9 C 2 7.9 2.9 7 4 7 Z',
    'M 4 7 L 4 5.5 C 4 4.7 4.7 4 5.5 4 L 17 4',
    'M 15 11.5 L 21 11.5 L 21 14.5 L 15 14.5 C 14.2 14.5 13.5 13.8 13.5 13 C 13.5 12.2 14.2 11.5 15 11.5 Z',
  ],
  // ID Card (license)
  license: [
    'M 3 5 L 21 5 C 21.6 5 22 5.4 22 6 L 22 18 C 22 18.6 21.6 19 21 19 L 3 19 C 2.4 19 2 18.6 2 18 L 2 6 C 2 5.4 2.4 5 3 5 Z',
    'M 2 9.5 L 22 9.5',
    'M 6 14 L 11 14',
    'M 15 14 L 18 14',
  ],
  // Wrench / Tools (spare_parts)
  spare_parts: [
    'M 14.5 4.5 C 12.5 5.2 11.5 7.5 12.2 9.5 L 5.2 16.5 C 4.4 17.3 4.4 18.6 5.2 19.4 C 6 20.2 7.3 20.2 8.1 19.4 L 15.1 12.4 C 17.1 13.1 19.4 12.1 20.1 10.1 L 17.5 10.1 L 15.8 8.4 L 15.8 5.8 L 14.5 4.5 Z',
  ],
  // Receipt (other)
  other: [
    'M 5 3 L 19 3 L 19 20.5 L 16.5 18.5 L 14 20.5 L 12 18.5 L 10 20.5 L 7.5 18.5 L 5 20.5 Z',
    'M 8 8 L 16 8',
    'M 8 11.5 L 16 11.5',
    'M 8 15 L 13 15',
  ],
  // Document text (statement)
  statement: [
    'M 6 3 L 14 3 L 18 7 L 18 21 L 6 21 Z',
    'M 14 3 L 14 7 L 18 7',
    'M 9 11.5 L 15 11.5',
    'M 9 15 L 15 15',
    'M 9 18 L 13 18',
  ],
  // Cash banknote (amount)
  amount: [
    'M 3 7 L 21 7 L 21 17 L 3 17 Z',
    'M 12 9.5 C 13.4 9.5 14.5 10.6 14.5 12 C 14.5 13.4 13.4 14.5 12 14.5 C 10.6 14.5 9.5 13.4 9.5 12 C 9.5 10.6 10.6 9.5 12 9.5 Z',
    'M 6 10 L 6 14',
    'M 18 10 L 18 14',
  ],
  // Person (supervisor)
  person: [
    'M 12 4 C 14.2 4 16 5.8 16 8 C 16 10.2 14.2 12 12 12 C 9.8 12 8 10.2 8 8 C 8 5.8 9.8 4 12 4 Z',
    'M 5 20 C 5 16.5 8 14.5 12 14.5 C 16 14.5 19 16.5 19 20',
  ],
};

export const drawRoundedRect = (
  page: PDFPage,
  opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    color?: ReturnType<typeof rgb>;
    borderColor?: ReturnType<typeof rgb>;
    borderWidth?: number;
  }
): void => {
  const { x, y, width: w, height: h, color, borderColor, borderWidth } = opts;
  const r = Math.max(0, Math.min(opts.radius, w / 2, h / 2));
  if (r <= 0.1) {
    page.drawRectangle({ x, y, width: w, height: h, color, borderColor, borderWidth });
    return;
  }
  const k = r * 0.55228475;
  const f = (n: number) => Number(n.toFixed(2));
  const d = [
    `M ${f(r)} 0`,
    `L ${f(w - r)} 0`,
    `C ${f(w - r + k)} 0 ${f(w)} ${f(r - k)} ${f(w)} ${f(r)}`,
    `L ${f(w)} ${f(h - r)}`,
    `C ${f(w)} ${f(h - r + k)} ${f(w - r + k)} ${f(h)} ${f(w - r)} ${f(h)}`,
    `L ${f(r)} ${f(h)}`,
    `C ${f(r - k)} ${f(h)} 0 ${f(h - r + k)} 0 ${f(h - r)}`,
    `L 0 ${f(r)}`,
    `C 0 ${f(r - k)} ${f(r - k)} 0 ${f(r)} 0`,
    'Z',
  ].join(' ');

  page.drawSvgPath(d, {
    x,
    y: y + h,
    color,
    borderColor,
    borderWidth,
  });
};

export const drawRoundedGradientBar = (
  page: PDFPage,
  opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    startRgb?: [number, number, number];
    endRgb?: [number, number, number];
  }
): void => {
  const {
    x,
    y,
    width: w,
    height: h,
    radius,
    startRgb = [1.0, 0.553, 0.298], // #FF8D4C
    endRgb = [0.882, 0.322, 0.0],   // #E15200
  } = opts;
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));

  // Left and right rounded caps
  const capW = Math.min(w, r * 2 + 4);
  drawRoundedRect(page, {
    x,
    y,
    width: capW,
    height: h,
    radius: r,
    color: rgb(startRgb[0], startRgb[1], startRgb[2]),
  });
  drawRoundedRect(page, {
    x: x + w - capW,
    y,
    width: capW,
    height: h,
    radius: r,
    color: rgb(endRgb[0], endRgb[1], endRgb[2]),
  });

  // Smooth horizontal gradient fill across the inner span
  const innerStart = x + r;
  const innerW = Math.max(0, w - r * 2);
  const steps = 40;
  const sliceW = innerW / steps;
  for (let i = 0; i < steps; i++) {
    const t = steps > 1 ? i / (steps - 1) : 0;
    const cr = startRgb[0] + (endRgb[0] - startRgb[0]) * t;
    const cg = startRgb[1] + (endRgb[1] - startRgb[1]) * t;
    const cb = startRgb[2] + (endRgb[2] - startRgb[2]) * t;
    page.drawRectangle({
      x: innerStart + i * sliceW,
      y,
      width: sliceW + 0.6,
      height: h,
      color: rgb(cr, cg, cb),
    });
  }
};

export const drawPdfIconBadge = (
  page: PDFPage,
  iconKey: string,
  badgeX: number,
  badgeY: number,
  badgeSize: number,
  bgRgb: [number, number, number],
  iconColor: ReturnType<typeof rgb> = ICON_INK
): void => {
  drawRoundedRect(page, {
    x: badgeX,
    y: badgeY,
    width: badgeSize,
    height: badgeSize,
    radius: badgeSize * 0.28,
    color: rgb(bgRgb[0], bgRgb[1], bgRgb[2]),
  });

  const paths = ICON_PATHS[iconKey] || ICON_PATHS.other;
  const iconDrawSize = badgeSize * 0.64;
  const scale = iconDrawSize / 24;
  const pad = (badgeSize - iconDrawSize) / 2;
  const svgX = badgeX + pad;
  const svgY = badgeY + badgeSize - pad;

  for (const d of paths) {
    page.drawSvgPath(d, {
      x: svgX,
      y: svgY,
      scale,
      borderColor: iconColor,
      borderWidth: 1.5,
    });
  }
};
