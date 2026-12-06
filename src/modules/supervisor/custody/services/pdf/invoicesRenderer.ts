import { PDFDocument, rgb, PDFPage, PDFFont } from 'pdf-lib';
import { CustodyExpenseItem } from '../../../../../shared/services/custodyApi';
import { fetchImageBytes } from './fontAssetCache';
import { amountToArabicWords } from '../../../../../utils/arabicNumberToWords';
import { drawPdfIconBadge, drawRoundedGradientBar, drawRoundedRect } from './vectorIcons';
import {
  PAGE_WIDTH,
  MARGIN,
  CONTENT_WIDTH,
  CATEGORY_ORDER,
  formatArabicTextForFontkit,
  PdfPainters,
  ExportPdfOptions,
} from './arabicDrawHelpers';

const INK = rgb(0.07, 0.09, 0.15);
const MUTED = rgb(0.42, 0.45, 0.5);
const BORDER = rgb(0.88, 0.9, 0.93);
const SECTION_BORDER = rgb(0.8, 0.83, 0.87);
const SHADOW = rgb(0.91, 0.92, 0.94);
const SURFACE = rgb(0.976, 0.98, 0.984);
const PILL_BG = rgb(0.9, 0.91, 0.93);

const CAT_PASTEL_BG: Record<string, [number, number, number]> = {
  fuel: [0.996, 0.953, 0.78],
  internet_advance: [0.878, 0.949, 0.996],
  advance: [0.929, 0.914, 0.996],
  license: [0.859, 0.918, 0.996],
  spare_parts: [0.863, 0.988, 0.906],
  other: [0.945, 0.961, 0.976],
};

export const SECTION_GAP = 14;
const SECTION_PAD = 12;
const CAT_HEADING_H = 28;
const HEADING_GAP = 10;
const CARD_GAP = 10;
const CARD_HEADER_H = 28;
const CARD_FOOTER_H = 28;
const CARD_IMG_H = 175;
const IMG_CARD_H = CARD_HEADER_H + CARD_IMG_H + 12 + CARD_FOOTER_H; // 243pt
const COMPACT_CARD_H = CARD_HEADER_H + 22 + CARD_FOOTER_H; // 78pt
export const EMPTY_INVOICES_CARD_H = 66;

export interface PreparedInvoice {
  exp: CustodyExpenseItem;
  imgData: { bytes: Uint8Array; isJpg: boolean } | null;
  cardHeight: number;
}

export interface PreparedCategorySection {
  key: string;
  label: string;
  items: PreparedInvoice[];
  sectionCardHeight: number;
}

export const prepareInvoiceSections = async (
  expenses: CustodyExpenseItem[],
  options?: ExportPdfOptions
): Promise<PreparedCategorySection[]> => {
  if (expenses.length === 0) return [];

  const knownKeys = new Set(CATEGORY_ORDER.map((c) => c.key));
  const rawGroups: Array<{ key: string; label: string; expenses: CustodyExpenseItem[] }> = [];

  CATEGORY_ORDER.forEach((cat) => {
    const catExps = expenses.filter((e) => e.category === cat.key);
    if (catExps.length > 0) {
      rawGroups.push({ key: cat.key, label: cat.label, expenses: catExps });
    }
  });

  const remaining = expenses.filter((e) => !knownKeys.has(e.category));
  if (remaining.length > 0) {
    const otherGroup = rawGroups.find((g) => g.key === 'other');
    if (otherGroup) {
      otherGroup.expenses.push(...remaining);
    } else {
      rawGroups.push({ key: 'other', label: 'مصاريف أخرى', expenses: remaining });
    }
  }

  const sections: PreparedCategorySection[] = [];
  for (const group of rawGroups) {
    const items: PreparedInvoice[] = [];
    for (const exp of group.expenses) {
      const imgData = exp.image_url
        ? await fetchImageBytes(exp.image_url, !!options?.forceRegenerate)
        : null;
      items.push({
        exp,
        imgData,
        cardHeight: imgData ? IMG_CARD_H : COMPACT_CARD_H,
      });
    }
    const cardsTotalH =
      items.reduce((sum, it) => sum + it.cardHeight, 0) + CARD_GAP * Math.max(0, items.length - 1);
    const sectionCardHeight = SECTION_PAD + CAT_HEADING_H + HEADING_GAP + cardsTotalH + SECTION_PAD;
    sections.push({ key: group.key, label: group.label, items, sectionCardHeight });
  }

  return sections;
};

export const renderInvoicesOnSinglePage = async ({
  pdfDoc,
  page,
  startY,
  sections,
  fontRegular,
  fontBold,
  painters,
}: {
  pdfDoc: PDFDocument;
  page: PDFPage;
  startY: number;
  sections: PreparedCategorySection[];
  fontRegular: PDFFont;
  fontBold: PDFFont;
  painters: PdfPainters;
}): Promise<void> => {
  let cursorY = startY;

  if (sections.length === 0) {
    const cardBottomY = cursorY - EMPTY_INVOICES_CARD_H;
    drawRoundedRect(page, {
      x: MARGIN + 1.5,
      y: cardBottomY - 1.5,
      width: CONTENT_WIDTH,
      height: EMPTY_INVOICES_CARD_H,
      radius: 12,
      color: SHADOW,
    });
    drawRoundedRect(page, {
      x: MARGIN,
      y: cardBottomY,
      width: CONTENT_WIDTH,
      height: EMPTY_INVOICES_CARD_H,
      radius: 12,
      color: rgb(1, 1, 1),
      borderColor: SECTION_BORDER,
      borderWidth: 1,
    });
    painters.drawCenteredRtlText(
      page,
      'لا توجد فواتير مسجلة لهذا اليوم',
      PAGE_WIDTH / 2,
      cardBottomY + EMPTY_INVOICES_CARD_H / 2 - 4,
      11.5,
      fontBold,
      MUTED
    );
    return;
  }

  const INNER_X = MARGIN + SECTION_PAD;
  const INNER_W = CONTENT_WIDTH - SECTION_PAD * 2;
  const CARD_IMG_W = INNER_W - 18;

  for (const section of sections) {
    const sectionBottomY = cursorY - section.sectionCardHeight;

    // Outer Category Section Card (rounded corners matching Preview 1:1)
    drawRoundedRect(page, {
      x: MARGIN + 1.5,
      y: sectionBottomY - 1.5,
      width: CONTENT_WIDTH,
      height: section.sectionCardHeight,
      radius: 12,
      color: SHADOW,
    });
    drawRoundedRect(page, {
      x: MARGIN,
      y: sectionBottomY,
      width: CONTENT_WIDTH,
      height: section.sectionCardHeight,
      radius: 12,
      color: rgb(1, 1, 1),
      borderColor: SECTION_BORDER,
      borderWidth: 1,
    });

    // Category Heading with AAMS Coral->Burnt Orange Gradient Bar
    let curY = cursorY - SECTION_PAD;
    drawRoundedGradientBar(page, {
      x: INNER_X,
      y: curY - CAT_HEADING_H,
      width: INNER_W,
      height: CAT_HEADING_H,
      radius: 8,
    });
    const badgeSize = 19;
    const badgeX = INNER_X + INNER_W - badgeSize - 7;
    const badgeY = curY - CAT_HEADING_H + (CAT_HEADING_H - badgeSize) / 2;
    drawPdfIconBadge(page, section.key, badgeX, badgeY, badgeSize, [0.96, 0.56, 0.34], rgb(1, 1, 1));
    painters.drawRtlText(page, section.label, badgeX - 8, curY - 18, 12, fontBold, rgb(1, 1, 1));
    curY -= CAT_HEADING_H + HEADING_GAP;

    // Render all unified Invoice Post Cards inside the Section Card
    for (const { exp, imgData, cardHeight } of section.items) {
      const cardBottomY = curY - cardHeight;

      // Single unified rounded white card (NO separate header/footer boxes!)
      drawRoundedRect(page, {
        x: INNER_X,
        y: cardBottomY,
        width: INNER_W,
        height: cardHeight,
        radius: 10,
        color: rgb(1, 1, 1),
        borderColor: BORDER,
        borderWidth: 0.9,
      });

      // Top row inside card: Statement icon + Name + optional export pill
      const rightEdgeX = INNER_X + INNER_W - 10;
      const iconBoxSize = 15;
      drawPdfIconBadge(
        page,
        'statement',
        rightEdgeX - iconBoxSize,
        curY - 21.5,
        iconBoxSize,
        [0.945, 0.961, 0.976]
      );
      const titleRightX = rightEdgeX - iconBoxSize - 7;
      const nameW = painters.drawRtlText(
        page,
        exp.recipient_name || '—',
        titleRightX,
        curY - 17.5,
        11,
        fontBold,
        INK
      );

      if (exp.export_number && exp.export_number.trim()) {
        const noteLabel = `وارد ${exp.export_number.trim()}`;
        const formattedNote = formatArabicTextForFontkit(noteLabel);
        const textW = fontBold.widthOfTextAtSize(formattedNote, 8.5);
        const pillW = textW + 12;
        const pillX = titleRightX - nameW - 8 - pillW;
        drawRoundedRect(page, { x: pillX, y: curY - 21, width: pillW, height: 14, radius: 4, color: PILL_BG });
        painters.drawRtlText(
          page,
          noteLabel,
          pillX + pillW - 6,
          curY - 17,
          8.5,
          fontBold,
          rgb(0.22, 0.25, 0.32)
        );
      }

      // Middle: Soft borderless rounded image surface (feels unified inside the card)
      if (!imgData) {
        painters.drawCenteredRtlText(
          page,
          'بدون صورة مرفقة',
          INNER_X + INNER_W / 2,
          cardBottomY + CARD_FOOTER_H + 8,
          8.5,
          fontRegular,
          MUTED
        );
      } else {
        let embeddedImg = null;
        try {
          embeddedImg = imgData.isJpg
            ? await pdfDoc.embedJpg(imgData.bytes)
            : await pdfDoc.embedPng(imgData.bytes);
        } catch {
          try {
            embeddedImg = imgData.isJpg
              ? await pdfDoc.embedPng(imgData.bytes)
              : await pdfDoc.embedJpg(imgData.bytes);
          } catch (embedErr) {
            console.warn('[PDF] Embed image fallback error:', embedErr);
          }
        }

        const imgBoxX = INNER_X + (INNER_W - CARD_IMG_W) / 2;
        const imgBoxY = cardBottomY + CARD_FOOTER_H + 6;
        drawRoundedRect(page, {
          x: imgBoxX,
          y: imgBoxY,
          width: CARD_IMG_W,
          height: CARD_IMG_H,
          radius: 8,
          color: SURFACE,
        });

        if (embeddedImg) {
          const imgAspect = embeddedImg.width / embeddedImg.height;
          const boxAspect = CARD_IMG_W / CARD_IMG_H;
          const drawW = imgAspect > boxAspect ? CARD_IMG_W : CARD_IMG_H * imgAspect;
          const drawH = imgAspect > boxAspect ? CARD_IMG_W / imgAspect : CARD_IMG_H;
          const drawX = imgAspect > boxAspect ? imgBoxX : imgBoxX + (CARD_IMG_W - drawW) / 2;
          const drawY = imgAspect > boxAspect ? imgBoxY + (CARD_IMG_H - drawH) / 2 : imgBoxY;
          page.drawImage(embeddedImg, { x: drawX, y: drawY, width: drawW, height: drawH });
        }
      }

      // Bottom row inside same card: Right = Amount + Riyal | Left = Amount in Arabic Words
      drawPdfIconBadge(
        page,
        'amount',
        rightEdgeX - iconBoxSize,
        cardBottomY + 7,
        iconBoxSize,
        [0.863, 0.988, 0.906]
      );
      painters.drawAmountWithSymbolRtl(
        page,
        exp.amount,
        rightEdgeX - iconBoxSize - 7,
        cardBottomY + 10.5,
        11.5,
        fontBold,
        INK
      );

      const formattedWords = formatArabicTextForFontkit(amountToArabicWords(exp.amount));
      page.drawText(formattedWords, {
        x: INNER_X + 10,
        y: cardBottomY + 11,
        size: 9.5,
        font: fontBold,
        color: MUTED,
      });

      curY -= cardHeight + CARD_GAP;
    }

    cursorY = sectionBottomY - SECTION_GAP;
  }
};
