import { PDFDocument, rgb, degrees, PDFPage, PDFFont, PDFImage } from 'pdf-lib';
import { CustodyDayData, CustodyExpenseItem } from '../../../../../shared/services/custodyApi';
import { amountToArabicWords } from '../../../../../utils/arabicNumberToWords';
import { drawPdfIconBadge, drawRoundedRect } from './vectorIcons';
import {
  PAGE_WIDTH,
  MARGIN,
  CONTENT_WIDTH,
  formatArabicTextForFontkit,
  PdfPainters,
  ExportPdfOptions,
} from './arabicDrawHelpers';

const getFirstAndLastName = (fullName: string): string => {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[parts.length - 1]}`;
};

export const isIbrahimMahmoudUser = (user: any): boolean => {
  const candidates = [user?.name, user?.username, user?.full_name];
  return candidates.some((raw) => {
    const norm = String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/\s+/g, ' ');
    return (
      (norm.includes('ابراهيم') && norm.includes('محمود')) ||
      (norm.includes('ibrahim') && norm.includes('mahmoud'))
    );
  });
};

const INK = rgb(0.07, 0.09, 0.15);
const MUTED = rgb(0.42, 0.45, 0.5);
const BORDER = rgb(0.88, 0.9, 0.93);
const SECTION_BORDER = rgb(0.8, 0.83, 0.87);
const SHADOW = rgb(0.91, 0.92, 0.94);
const SURFACE = rgb(0.976, 0.98, 0.984);
const TABLE_HDR = rgb(0.953, 0.957, 0.965);
const GREEN = rgb(0.08, 0.5, 0.24);
const RED = rgb(0.86, 0.15, 0.15);

export const SUMMARY_CARD_PAD = 12;
export const FOOTER_CARD_H = 82;
export const FOOTER_NAME_ONLY_H = 26;

export const computeSummaryCardHeight = (hasLedger: boolean): number => {
  // Top pad (14) + topLine (3) + gap (10) + header (28) + gap (12) + divider (1) + gap (14) = 82
  // KPI row (56) + gap (8) + words bar (22) + gap (16) = 102
  // Breakdown title (20) + header (21) + 6 rows (126) + total (24) = 191
  // Optional Ledger: gap (16) + title (20) + ledger card (279) = 315
  // Bottom pad (16)
  return 82 + 102 + 191 + (hasLedger ? 315 : 0) + 16;
};

const extractMonthAndDay = (dateStr: string): { month: string; day: string } => {
  const parts = String(dateStr || '').trim().split('-');
  if (parts.length === 3) {
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    return {
      month: isNaN(m) ? parts[1] : String(m),
      day: isNaN(d) ? parts[2] : String(d),
    };
  }
  return { month: '', day: '' };
};

export const renderReportFooterCard = ({
  page,
  cardTopY,
  cleanDateStr,
  fontRegular,
  fontBold,
  painters,
  signatureImg,
  options,
}: {
  page: PDFPage;
  cardTopY: number;
  cleanDateStr: string;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  painters: PdfPainters;
  signatureImg: PDFImage | null;
  options?: ExportPdfOptions;
}): void => {
  const rawSupervisorName = options?.user?.name || options?.user?.username || 'ابراهيم محمود';
  const supervisorName = getFirstAndLastName(rawSupervisorName);
  const showSignature = isIbrahimMahmoudUser(options?.user ?? { name: rawSupervisorName });
  const RIGHT_X = PAGE_WIDTH - MARGIN - 10;

  // Transparent footer (no card background): Supervisor name on right, signature only for ابراهيم محمود
  const nameY = cardTopY - 14;
  const iconSize = 15;
  drawPdfIconBadge(page, 'person', RIGHT_X - iconSize, nameY - 3, iconSize, [0.953, 0.957, 0.965]);
  const nameW = painters.drawRtlText(page, supervisorName, RIGHT_X - iconSize - 5, nameY, 12, fontBold, INK);

  if (!showSignature) return;

  const sigDateInk = rgb(0.32, 0.34, 0.38);
  const sigBoxW = 68;
  const sigH = 68;
  const sigW = signatureImg ? sigH * (signatureImg.width / signatureImg.height) : 38;
  const blockCenterX = RIGHT_X - (iconSize + 5 + nameW) / 2;
  const sigBoxLeft = blockCenterX - sigBoxW / 2;
  const sigX = blockCenterX - sigW / 2;
  // Overlapping the bottom of the supervisor's name naturally (matches Preview marginTop: -18)
  const sigY = nameY - sigH + 16;

  if (signatureImg) {
    page.drawImage(signatureImg, { x: sigX, y: sigY, width: sigW, height: sigH });
  }

  // Exact 1:1 coordinate mapping from Preview sigBox (68x70):
  // sigMonth: top: 20, left: 20, rotate: -22deg | sigDay: bottom: 18, right: 11, rotate: -22deg
  const { month, day } = extractMonthAndDay(cleanDateStr);
  if (month) {
    const mTxt = formatArabicTextForFontkit(month);
    page.drawText(mTxt, {
      x: sigBoxLeft + 20,
      y: sigY + sigH - 29,
      size: 11,
      font: fontRegular,
      color: sigDateInk,
      rotate: degrees(22),
    });
  }
  if (day) {
    const dTxt = formatArabicTextForFontkit(day);
    const dWidth = fontRegular.widthOfTextAtSize(dTxt, 11);
    page.drawText(dTxt, {
      x: sigBoxLeft + sigBoxW - 11 - dWidth,
      y: sigY + 17,
      size: 11,
      font: fontRegular,
      color: sigDateInk,
      rotate: degrees(22),
    });
  }
};

export const renderPageOneSummaryAndLedger = async ({
  pdfDoc,
  page1,
  cardTopY,
  cardHeight,
  day,
  cleanDateStr,
  effectiveOpening,
  addedAmount,
  totalExpenses,
  closingBalance,
  expenses,
  fontRegular,
  fontBold,
  logoImg,
  painters,
  ledgerImgData,
  options,
}: {
  pdfDoc: PDFDocument;
  page1: PDFPage;
  cardTopY: number;
  cardHeight: number;
  day: CustodyDayData;
  cleanDateStr: string;
  effectiveOpening: number;
  addedAmount: number;
  totalExpenses: number;
  closingBalance: number;
  expenses: CustodyExpenseItem[];
  fontRegular: PDFFont;
  fontBold: PDFFont;
  logoImg: PDFImage | null;
  painters: PdfPainters;
  ledgerImgData: { bytes: Uint8Array; isJpg: boolean } | null;
  options?: ExportPdfOptions;
}): Promise<number> => {
  const rawSupervisorName = options?.user?.name || options?.user?.username || 'ابراهيم محمود';
  const supervisorName = getFirstAndLastName(rawSupervisorName);
  const INNER_X = MARGIN + SUMMARY_CARD_PAD;
  const INNER_W = CONTENT_WIDTH - SUMMARY_CARD_PAD * 2;
  const RIGHT_X = INNER_X + INNER_W;
  const cardBottomY = cardTopY - cardHeight;

  // Outer White Summary Card (rounded corners matching Preview 1:1)
  drawRoundedRect(page1, {
    x: MARGIN + 1.5,
    y: cardBottomY - 1.5,
    width: CONTENT_WIDTH,
    height: cardHeight,
    radius: 12,
    color: SHADOW,
  });
  drawRoundedRect(page1, {
    x: MARGIN,
    y: cardBottomY,
    width: CONTENT_WIDTH,
    height: cardHeight,
    radius: 12,
    color: rgb(1, 1, 1),
    borderColor: SECTION_BORDER,
    borderWidth: 1,
  });

  // Clean Executive Top Line inside card
  let curY = cardTopY - 14;
  drawRoundedRect(page1, { x: INNER_X, y: curY - 3, width: INNER_W, height: 3, radius: 1.5, color: INK });
  curY -= 13;

  // Right: Original Logo + AAMS LOGISTICS | Center: تقرير العهدة اليومي | Left: Date + Supervisor
  const logoSize = 28;
  const brandY = curY - logoSize;
  const aamsW = fontBold.widthOfTextAtSize('AAMS', 14);
  page1.drawText('AAMS', { x: RIGHT_X - aamsW, y: brandY + 12, size: 14, font: fontBold, color: INK });
  const logW = fontBold.widthOfTextAtSize('LOGISTICS', 6);
  page1.drawText('LOGISTICS', { x: RIGHT_X - logW, y: brandY + 2, size: 6, font: fontBold, color: MUTED });
  if (logoImg) {
    page1.drawImage(logoImg, { x: RIGHT_X - aamsW - 8 - logoSize, y: brandY, width: logoSize, height: logoSize });
  }

  painters.drawCenteredRtlText(page1, 'تقرير العهدة اليومي', PAGE_WIDTH / 2, brandY + 9, 13.5, fontBold, INK);

  const dividerY = brandY - 12;
  page1.drawRectangle({ x: INNER_X, y: dividerY, width: INNER_W, height: 1, color: BORDER });
  curY = dividerY - 14;

  const STAT_CARD_H = 56;
  const GAP = 7;
  const STAT_CARD_W = (INNER_W - GAP * 3) / 4;
  const statBoxes = [
    { title: 'الافتتاحي', amount: effectiveOpening, bg: SURFACE, border: BORDER, titleColor: MUTED, valColor: INK },
    { title: 'المضافة', amount: addedAmount, bg: SURFACE, border: BORDER, titleColor: MUTED, valColor: GREEN },
    { title: 'المصاريف', amount: totalExpenses, bg: SURFACE, border: BORDER, titleColor: MUTED, valColor: RED },
    { title: 'الصافي المتبقي', amount: closingBalance, bg: INK, border: INK, titleColor: rgb(0.8, 0.82, 0.86), valColor: rgb(1, 1, 1) },
  ];

  statBoxes.forEach((item, idx) => {
    const cardX = RIGHT_X - (idx + 1) * STAT_CARD_W - idx * GAP;
    drawRoundedRect(page1, {
      x: cardX,
      y: curY - STAT_CARD_H,
      width: STAT_CARD_W,
      height: STAT_CARD_H,
      radius: 8,
      color: item.bg,
      borderColor: item.border,
      borderWidth: 1,
    });
    painters.drawCenteredRtlText(page1, item.title, cardX + STAT_CARD_W / 2, curY - 17, 8.8, fontBold, item.titleColor);
    painters.drawCenteredAmount(page1, item.amount, cardX + STAT_CARD_W / 2, curY - 40, 12, fontBold, item.valColor);
  });

  curY -= STAT_CARD_H + 8;

  // Net balance in Arabic words — Label right, words value centered
  const WORDS_BAR_H = 22;
  drawRoundedRect(page1, {
    x: INNER_X,
    y: curY - WORDS_BAR_H,
    width: INNER_W,
    height: WORDS_BAR_H,
    radius: 7,
    color: SURFACE,
    borderColor: BORDER,
    borderWidth: 0.8,
  });
  const wordsLabelW = painters.drawRtlText(page1, 'صافي العهدة بالحروف:', RIGHT_X - 10, curY - 14.5, 9, fontBold, MUTED);
  const wordsCenterX = (INNER_X + (RIGHT_X - 10 - wordsLabelW)) / 2;
  painters.drawCenteredRtlText(
    page1,
    `${amountToArabicWords(closingBalance)} فقط لا غير`,
    wordsCenterX,
    curY - 14.5,
    9.5,
    fontBold,
    INK
  );
  curY -= WORDS_BAR_H + 16;

  // Section 2: Clean Breakdown Table
  painters.drawRtlText(page1, 'تفصيل المصاريف', RIGHT_X, curY - 10, 11.5, fontBold, INK);
  curY -= 20;

  const TABLE_ROW_H = 21;
  page1.drawRectangle({
    x: INNER_X,
    y: curY - TABLE_ROW_H,
    width: INNER_W,
    height: TABLE_ROW_H,
    color: TABLE_HDR,
    borderColor: BORDER,
    borderWidth: 1,
  });

  const catCols = [
    { title: 'القسم', width: INNER_W * 0.45 },
    { title: 'العدد', width: INNER_W * 0.24 },
    { title: 'المبلغ', width: INNER_W * 0.31 },
  ];

  let colAccX = RIGHT_X;
  catCols.forEach((col) => {
    painters.drawCenteredRtlText(page1, col.title, colAccX - col.width / 2, curY - 14, 9.5, fontBold, rgb(0.22, 0.25, 0.32));
    colAccX -= col.width;
  });
  curY -= TABLE_ROW_H;

  const categoriesList = [
    { key: 'fuel', label: 'بنزين', val: day.totals?.fuel || 0 },
    { key: 'internet_advance', label: 'سلفة نت', val: day.totals?.internet_advance || 0 },
    { key: 'advance', label: 'سلفة شخصية', val: day.totals?.advance || 0 },
    { key: 'license', label: 'رخصة القيادة', val: day.totals?.license || 0 },
    { key: 'spare_parts', label: 'قطع غيار', val: day.totals?.spare_parts || 0 },
    { key: 'other', label: 'مصاريف أخرى', val: day.totals?.other || 0 },
  ];

  categoriesList.forEach((cat) => {
    page1.drawRectangle({
      x: INNER_X,
      y: curY - TABLE_ROW_H,
      width: INNER_W,
      height: TABLE_ROW_H,
      color: rgb(1, 1, 1),
      borderColor: BORDER,
      borderWidth: 0.7,
    });
    const count = expenses.filter((e) => e.category === cat.key).length;
    colAccX = RIGHT_X;
    painters.drawRtlText(page1, cat.label, colAccX - 14, curY - 14, 10, fontBold, INK);
    colAccX -= catCols[0].width;
    painters.drawCenteredRtlText(page1, count > 0 ? `${count}` : '—', colAccX - catCols[1].width / 2, curY - 14, 9.5, fontBold, count > 0 ? INK : MUTED);
    colAccX -= catCols[1].width;
    if (cat.val > 0) {
      painters.drawCenteredAmount(page1, cat.val, colAccX - catCols[2].width / 2, curY - 14, 10, fontBold, INK);
    } else {
      painters.drawCenteredRtlText(page1, '—', colAccX - catCols[2].width / 2, curY - 14, 9.5, fontRegular, MUTED);
    }
    curY -= TABLE_ROW_H;
  });

  const TOTAL_ROW_H = 24;
  page1.drawRectangle({
    x: INNER_X,
    y: curY - TOTAL_ROW_H,
    width: INNER_W,
    height: TOTAL_ROW_H,
    color: SURFACE,
    borderColor: BORDER,
    borderWidth: 1,
  });
  page1.drawRectangle({ x: INNER_X, y: curY - 1.2, width: INNER_W, height: 1.2, color: INK });
  painters.drawRtlText(page1, 'الإجمالي', RIGHT_X - 14, curY - 16, 10.5, fontBold, INK);
  painters.drawCenteredRtlText(page1, `${expenses.length}`, RIGHT_X - catCols[0].width - catCols[1].width / 2, curY - 16, 10, fontBold, INK);
  painters.drawCenteredAmount(page1, totalExpenses, INNER_X + catCols[2].width / 2, curY - 16, 11, fontBold, RED);
  curY -= TOTAL_ROW_H;

  // Section 3: Daily Ledger Photo
  if (ledgerImgData) {
    curY -= 16;
    painters.drawRtlText(page1, 'دفتر اليومية', RIGHT_X, curY - 10, 11.5, fontBold, INK);
    curY -= 20;

    const CARD_IMG_W = INNER_W - 14;
    const CARD_IMG_H = 265;
    const LEDGER_CARD_H = CARD_IMG_H + 14;
    drawRoundedRect(page1, {
      x: INNER_X,
      y: curY - LEDGER_CARD_H,
      width: INNER_W,
      height: LEDGER_CARD_H,
      radius: 8,
      color: SURFACE,
      borderColor: BORDER,
      borderWidth: 0.8,
    });

    const imgBoxX = INNER_X + 7;
    const imgBoxY = curY - LEDGER_CARD_H + 7;
    try {
      let embeddedImg: PDFImage | null = null;
      try {
        embeddedImg = ledgerImgData.isJpg
          ? await pdfDoc.embedJpg(ledgerImgData.bytes)
          : await pdfDoc.embedPng(ledgerImgData.bytes);
      } catch {
        embeddedImg = ledgerImgData.isJpg
          ? await pdfDoc.embedPng(ledgerImgData.bytes)
          : await pdfDoc.embedJpg(ledgerImgData.bytes);
      }
      if (embeddedImg) {
        const imgDim = embeddedImg.scaleToFit(CARD_IMG_W - 8, CARD_IMG_H - 8);
        page1.drawImage(embeddedImg, {
          x: imgBoxX + (CARD_IMG_W - imgDim.width) / 2,
          y: imgBoxY + (CARD_IMG_H - imgDim.height) / 2,
          width: imgDim.width,
          height: imgDim.height,
        });
      }
    } catch (embedErr) {
      console.warn('[PDF] Failed to embed ledger image:', embedErr);
    }
  }

  return cardBottomY;
};
