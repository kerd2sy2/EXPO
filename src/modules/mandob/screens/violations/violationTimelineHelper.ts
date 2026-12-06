import { Language } from '../../../../types/delegate';
import { DelegateViolation } from '../../../../services/api';
import { formatViolationDate } from './violationsHelpers';

export interface TimelineStepItem {
  key: string;
  state: 'done' | 'active' | 'upcoming';
  title: string;
  amountLabel?: string;
  paymentAmount?: string;
  amountColor?: string;
  remainingAmount?: string;
  timeText?: string;
  dateText?: string;
  extraDetails?: string;
}

export interface TimelineLabels {
  deductionAmountLabel: string;
  paymentLabel: string;
  remainingLabel: string;
  timeLabel: string;
  dateLabel: string;
  step1Title: string;
  stepPending: string;
  stepPartialDone: string;
  stepDisputed: string;
  stepDeducted: string;
  stepPaid: string;
}

export const TIMELINE_LABELS: Record<Language, TimelineLabels> = {
  ar: {
    deductionAmountLabel: 'قيمة الخصم',
    paymentLabel: 'قيمة الدفعة',
    remainingLabel: 'المتبقي',
    timeLabel: 'الوقت',
    dateLabel: 'التاريخ',
    step1Title: 'تم تسجيل الخصم',
    stepPending: 'بانتظار الخصم من الراتب',
    stepPartialDone: 'تم خصم دفعة جزئية',
    stepDisputed: 'معترض عليه وقيد المراجعة',
    stepDeducted: 'تم الخصم بالكامل من الراتب',
    stepPaid: 'تم السداد بالكامل',
  },
  en: {
    deductionAmountLabel: 'Deduction Amount',
    paymentLabel: 'Payment',
    remainingLabel: 'Remaining',
    timeLabel: 'Time',
    dateLabel: 'Date',
    step1Title: 'Deduction Recorded',
    stepPending: 'Pending salary deduction',
    stepPartialDone: 'Partial deduction applied',
    stepDisputed: 'Disputed & under review',
    stepDeducted: 'Fully deducted from salary',
    stepPaid: 'Fully paid',
  },
  ur: {
    deductionAmountLabel: 'کٹوتی کی رقم',
    paymentLabel: 'قسط کی رقم',
    remainingLabel: 'باقی',
    timeLabel: 'وقت',
    dateLabel: 'تاریخ',
    step1Title: 'کٹوتی درج کی گئی',
    stepPending: 'تنخواہ سے کٹوتی کا انتظار',
    stepPartialDone: 'جزوی کٹوتی مکمل',
    stepDisputed: 'زیرِ اعتراض اور جائزہ',
    stepDeducted: 'تنخواہ سے مکمل منہا',
    stepPaid: 'مکمل ادا کر دیا گیا',
  },
  bn: {
    deductionAmountLabel: 'কর্তনের পরিমাণ',
    paymentLabel: 'কিস্তির পরিমাণ',
    remainingLabel: 'বাকি',
    timeLabel: 'সময়',
    dateLabel: 'তারিখ',
    step1Title: 'কর্তন নথিভুক্ত হয়েছে',
    stepPending: 'বেতন থেকে কর্তনের অপেক্ষায়',
    stepPartialDone: 'আংশিক কর্তন সম্পন্ন',
    stepDisputed: 'আপত্তি ও পর্যালোচনাধীন',
    stepDeducted: 'বেতন থেকে সম্পূর্ণ কর্তন',
    stepPaid: 'সম্পূর্ণ পরিশোধিত',
  },
};

function formatStepTime(iso?: string, lang: Language = 'ar'): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const locale =
      lang === 'ar' ? 'ar-SA' : lang === 'bn' ? 'bn-BD' : lang === 'ur' ? 'ur-PK' : 'en-US';
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function parseRemainingFromDetails(details?: string): number | null {
  if (!details) return null;
  const match = details.match(/المتبقي\s*([0-9]+(?:\.[0-9]+)?)/);
  if (match && match[1]) return Number(match[1]);
  if (details.includes('اكتمل الخصم')) return 0;
  return null;
}

export function buildViolationTimelineSteps(
  item: DelegateViolation,
  lang: Language,
  unit: string
): TimelineStepItem[] {
  const labels = TIMELINE_LABELS[lang] || TIMELINE_LABELS.ar;
  const amount = Number(item.amount || 0);
  const status = String(item.status || 'RECORDED').toUpperCase();
  const paid =
    item.paid_amount !== undefined
      ? Number(item.paid_amount)
      : status === 'DEDUCTED' || status === 'PAID'
        ? amount
        : 0;
  const remaining = Math.max(0, amount - paid);
  const baseDate = formatViolationDate(item.violation_date, lang);
  const baseTime = formatStepTime(item.created_at, lang);

  const rawHistory = (item as any).history_log;
  let parsedHistory: Array<{
    type?: string;
    title?: string;
    details?: string;
    amount?: number;
    at?: string;
  }> = [];
  if (Array.isArray(rawHistory)) {
    parsedHistory = rawHistory;
  } else if (typeof rawHistory === 'string' && rawHistory.trim().startsWith('[')) {
    try {
      const arr = JSON.parse(rawHistory);
      if (Array.isArray(arr)) parsedHistory = arr;
    } catch {}
  }

  const steps: TimelineStepItem[] = [];

  if (parsedHistory.length > 0) {
    parsedHistory.forEach((h, idx) => {
      const stepType = String(h.type || '').toUpperCase();
      const stepAmt = typeof h.amount === 'number' && h.amount > 0 ? h.amount : 0;
      const parsedRem = parseRemainingFromDetails(h.details);
      const isRecorded = stepType === 'RECORDED';
      const isPayment = stepType === 'PAYMENT' || stepType === 'DEDUCTED';

      const paymentAmount = isPayment && stepAmt > 0
        ? `${stepAmt.toLocaleString('en-US')} ${unit}`
        : isRecorded && stepAmt > 0
          ? `${stepAmt.toLocaleString('en-US')} ${unit}`
          : undefined;

      const remainingAmount =
        !isRecorded && parsedRem !== null
          ? `${parsedRem.toLocaleString('en-US')} ${unit}`
          : undefined;

      steps.push({
        key: `hist_${idx}_${stepType || 'step'}`,
        state: 'done',
        title: h.title || labels.step1Title,
        amountLabel: isRecorded ? labels.deductionAmountLabel : labels.paymentLabel,
        paymentAmount,
        amountColor: isRecorded ? '#ef4444' : '#10b981',
        remainingAmount,
        timeText: formatStepTime(h.at, lang) || (isRecorded ? baseTime : ''),
        dateText: h.at ? formatViolationDate(h.at, lang) : baseDate,
        extraDetails: !isPayment && !isRecorded && h.details ? h.details : undefined,
      });
    });

    if (remaining > 0 && status !== 'DEDUCTED' && status !== 'PAID') {
      steps.push({
        key: 'hist_remaining',
        state: paid > 0 ? 'active' : 'upcoming',
        title: status === 'DISPUTED' ? labels.stepDisputed : labels.stepPending,
        remainingAmount: `${remaining.toLocaleString('en-US')} ${unit}`,
      });
    }
    return steps;
  }

  // Fallback for legacy records without history_log
  steps.push({
    key: 'recorded',
    state: 'done',
    title: labels.step1Title,
    amountLabel: labels.deductionAmountLabel,
    paymentAmount: `${amount.toLocaleString('en-US')} ${unit}`,
    amountColor: '#ef4444',
    timeText: baseTime,
    dateText: baseDate,
  });

  const updatedAt: string | undefined = (item as any).updated_at;

  if (status === 'DEDUCTED' || status === 'PAID') {
    steps.push({
      key: 'closed',
      state: 'done',
      title: status === 'DEDUCTED' ? labels.stepDeducted : labels.stepPaid,
      paymentAmount: `${amount.toLocaleString('en-US')} ${unit}`,
      remainingAmount: `0 ${unit}`,
      timeText: formatStepTime(updatedAt, lang),
      dateText: updatedAt ? formatViolationDate(updatedAt, lang) : baseDate,
    });
  } else if (paid > 0 && remaining > 0) {
    steps.push({
      key: 'partial',
      state: 'done',
      title: labels.stepPartialDone,
      paymentAmount: `${paid.toLocaleString('en-US')} ${unit}`,
      remainingAmount: `${remaining.toLocaleString('en-US')} ${unit}`,
      timeText: formatStepTime(updatedAt, lang),
      dateText: updatedAt ? formatViolationDate(updatedAt, lang) : baseDate,
    });
    steps.push({
      key: 'rem',
      state: 'active',
      title: labels.stepPending,
      remainingAmount: `${remaining.toLocaleString('en-US')} ${unit}`,
    });
  } else {
    steps.push({
      key: 'pending',
      state: status === 'DISPUTED' ? 'active' : 'upcoming',
      title: status === 'DISPUTED' ? labels.stepDisputed : labels.stepPending,
      remainingAmount: `${remaining.toLocaleString('en-US')} ${unit}`,
    });
  }

  return steps;
}
