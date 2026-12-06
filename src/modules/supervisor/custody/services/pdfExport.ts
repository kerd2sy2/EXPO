import { PDFDocument, rgb, PDFImage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { CustodyDayData } from '../../../../shared/services/custodyApi';
import {
  evictImageCache,
  fetchImageBytes,
  getFontRegularBytes,
  getFontBoldBytes,
  getLogoBytes,
  getRiyalBytes,
  getSignatureBytes,
  invalidateCustodyPdfCache,
  getCustodyPdfCacheUri,
} from './pdf/fontAssetCache';
import {
  PAGE_WIDTH,
  toArabicDigits,
  formatArabicAmountForFontkit,
  formatArabicTextForFontkit,
  formatArabicDateForFontkit,
  ExportPdfOptions,
  createPdfPainters,
} from './pdf/arabicDrawHelpers';
import {
  FOOTER_CARD_H,
  FOOTER_NAME_ONLY_H,
  computeSummaryCardHeight,
  isIbrahimMahmoudUser,
  renderPageOneSummaryAndLedger,
  renderReportFooterCard,
} from './pdf/pageOneRenderer';
import {
  EMPTY_INVOICES_CARD_H,
  SECTION_GAP,
  prepareInvoiceSections,
  renderInvoicesOnSinglePage,
} from './pdf/invoicesRenderer';

export {
  evictImageCache,
  invalidateCustodyPdfCache,
  getCustodyPdfCacheUri,
  toArabicDigits,
  formatArabicAmountForFontkit,
  formatArabicTextForFontkit,
  formatArabicDateForFontkit,
  ExportPdfOptions,
};

const CANVAS_BG = rgb(0.953, 0.957, 0.965); // #f3f4f6 — matches Preview canvas 1:1
const TOP_MARGIN = 20;
const BOTTOM_MARGIN = 24;

export const exportCustodyDayToPdf = async (
  day: CustodyDayData,
  options?: ExportPdfOptions
): Promise<string> => {
  const cleanDateStr = String(day.date || '').trim();
  const activeLedgerUrl = options?.ledgerImageUrl || day.ledger_image_url;
  const cachedPdfUri = getCustodyPdfCacheUri(day, activeLedgerUrl, {
    branchId: options?.branchId,
    branchName: options?.branchName,
    user: options?.user,
  });

  if (!options?.forceRegenerate) {
    try {
      const info = await FileSystem.getInfoAsync(cachedPdfUri);
      if (info.exists && info.size > 2000) {
        if (options?.mode === 'share') {
          const isAvailable = await Sharing.isAvailableAsync();
          if (isAvailable) {
            await Sharing.shareAsync(cachedPdfUri, {
              mimeType: 'application/pdf',
              dialogTitle: `مشاركة تقرير العهدة (${cleanDateStr})`,
              UTI: 'com.adobe.pdf',
            });
          }
        }
        return cachedPdfUri;
      }
    } catch (_) {}
  } else {
    await FileSystem.deleteAsync(cachedPdfUri, { idempotent: true }).catch(() => {});
  }

  const allImageUrls: string[] = [];
  if (activeLedgerUrl) allImageUrls.push(activeLedgerUrl);
  (day.expenses || []).forEach((e) => {
    if (!e.is_excluded && e.image_url) allImageUrls.push(e.image_url);
  });
  if (allImageUrls.length > 0) {
    await Promise.all(allImageUrls.map((u) => fetchImageBytes(u, !!options?.forceRegenerate)));
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontRegular = await pdfDoc.embedFont(await getFontRegularBytes());
  const fontBold = await pdfDoc.embedFont(await getFontBoldBytes());

  let riyalImg: PDFImage | null = null;
  const riyalBytes = await getRiyalBytes();
  if (riyalBytes) {
    try { riyalImg = await pdfDoc.embedPng(riyalBytes); } catch (_) {}
  }

  let logoImg: PDFImage | null = null;
  const logoBytes = await getLogoBytes();
  if (logoBytes) {
    try { logoImg = await pdfDoc.embedPng(logoBytes); } catch (_) {}
  }

  const showIbrahimSig = isIbrahimMahmoudUser(options?.user);
  let signatureImg: PDFImage | null = null;
  if (showIbrahimSig) {
    const sigBytes = await getSignatureBytes();
    if (sigBytes) {
      try { signatureImg = await pdfDoc.embedPng(sigBytes); } catch (_) {}
    }
  }

  const painters = createPdfPainters(riyalImg);
  const effectiveOpening = day.opening_balance ?? 0;
  const addedAmount = day.added_amount ?? 0;
  const expenses = (day.expenses || []).filter((e) => !e.is_excluded);
  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const closingBalance = effectiveOpening + addedAmount - totalExpenses;

  // Pre-load ledger & prepare all category sections to calculate exact single-page height
  let ledgerImgData: { bytes: Uint8Array; isJpg: boolean } | null = null;
  if (activeLedgerUrl) {
    try {
      ledgerImgData = await fetchImageBytes(activeLedgerUrl, !!options?.forceRegenerate);
    } catch (_) {}
  }

  const summaryCardH = computeSummaryCardHeight(!!ledgerImgData);
  const sections = await prepareInvoiceSections(expenses, options);

  const invoicesBlockH =
    sections.length === 0
      ? SECTION_GAP + EMPTY_INVOICES_CARD_H
      : sections.reduce((sum, sec) => sum + SECTION_GAP + sec.sectionCardHeight, 0);

  const activeFooterH = showIbrahimSig ? FOOTER_CARD_H : FOOTER_NAME_ONLY_H;
  const footerBlockH = SECTION_GAP + activeFooterH;
  const totalPageHeight = TOP_MARGIN + summaryCardH + invoicesBlockH + footerBlockH + BOTTOM_MARGIN;

  // Create ONE continuous dynamic-height page with ZERO page breaks
  const page = pdfDoc.addPage([PAGE_WIDTH, totalPageHeight]);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_WIDTH,
    height: totalPageHeight,
    color: CANVAS_BG,
  });

  const summaryBottomY = await renderPageOneSummaryAndLedger({
    pdfDoc,
    page1: page,
    cardTopY: totalPageHeight - TOP_MARGIN,
    cardHeight: summaryCardH,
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
  });

  await renderInvoicesOnSinglePage({
    pdfDoc,
    page,
    startY: summaryBottomY - SECTION_GAP,
    sections,
    fontRegular,
    fontBold,
    painters,
  });

  renderReportFooterCard({
    page,
    cardTopY: BOTTOM_MARGIN + activeFooterH,
    cleanDateStr,
    fontRegular,
    fontBold,
    painters,
    signatureImg,
    options,
  });

  const base64Pdf = await pdfDoc.saveAsBase64();
  await FileSystem.writeAsStringAsync(cachedPdfUri, base64Pdf, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (options?.mode === 'share' || options?.mode === 'preview') {
    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(cachedPdfUri, {
        mimeType: 'application/pdf',
        dialogTitle:
          options.mode === 'preview'
            ? `معاينة تقرير العهدة (${cleanDateStr})`
            : `مشاركة تقرير العهدة (${cleanDateStr})`,
        UTI: 'com.adobe.pdf',
      });
    }
  }

  return cachedPdfUri;
};

export const prewarmCustodyPdf = async (
  day: CustodyDayData,
  options?: Omit<ExportPdfOptions, 'mode'>
): Promise<string> => {
  return exportCustodyDayToPdf(day, { ...options, mode: 'none' });
};
