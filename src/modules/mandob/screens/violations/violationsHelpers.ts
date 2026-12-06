import { Language } from '../../../../types/delegate';

export function getViolationStatusBadge(status: string, isDarkMode: boolean, t: any) {
  switch (status) {
    case 'RECORDED':
      return {
        label: t.violationStatusRecorded || 'مسجلة',
        bg: isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2',
        text: isDarkMode ? '#F87171' : '#DC2626',
        border: isDarkMode ? 'rgba(239, 68, 68, 0.3)' : '#FCA5A5',
        icon: 'alert-circle-outline' as const,
      };
    case 'PARTIAL':
      return {
        label: t.violationStatusPartial || 'مخصومة جزئياً',
        bg: isDarkMode ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7',
        text: isDarkMode ? '#FBBF24' : '#D97706',
        border: isDarkMode ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
        icon: 'hourglass-outline' as const,
      };
    case 'DEDUCTED':
      return {
        label: t.violationStatusDeducted || 'تم الخصم',
        bg: isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5',
        text: isDarkMode ? '#34D399' : '#059669',
        border: isDarkMode ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
        icon: 'checkmark-circle-outline' as const,
      };
    case 'DISPUTED':
      return {
        label: t.violationStatusDisputed || 'معترض عليها',
        bg: isDarkMode ? 'rgba(139, 92, 246, 0.15)' : '#ffedd5',
        text: isDarkMode ? '#C4B5FD' : '#f97316',
        border: isDarkMode ? 'rgba(139, 92, 246, 0.3)' : '#fed7aa',
        icon: 'help-circle-outline' as const,
      };
    case 'PAID':
      return {
        label: t.violationStatusPaid || 'مسددة',
        bg: isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5',
        text: isDarkMode ? '#34D399' : '#059669',
        border: isDarkMode ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
        icon: 'checkmark-circle-outline' as const,
      };
    default:
      return {
        label: status,
        bg: isDarkMode ? 'rgba(107, 114, 128, 0.15)' : '#F3F4F6',
        text: isDarkMode ? '#9CA3AF' : '#4B5563',
        border: isDarkMode ? 'rgba(107, 114, 128, 0.3)' : '#E5E7EB',
        icon: 'information-circle-outline' as const,
      };
  }
}

export function formatViolationDate(dateStr?: string, lang: Language = 'ar'): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr.split('T')[0];
    const locale =
      lang === 'ar' ? 'ar-SA' : lang === 'bn' ? 'bn-BD' : lang === 'ur' ? 'ur-PK' : 'en-US';
    return d.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr.split('T')[0];
  }
}

export function isPenaltyViolation(reason?: string, recordType?: string): boolean {
  const rt = String(recordType || '').toUpperCase().trim();
  if (rt === 'PENALTY') return true;
  if (rt === 'TRAFFIC') return false;
  if (!reason) return false;
  return (
    reason.includes('جزاء') ||
    reason.includes('خصم') ||
    reason.includes('تأخير') ||
    reason.includes('غياب') ||
    reason.includes('زي') ||
    reason.includes('عهدة') ||
    reason.includes('إهمال')
  );
}

const REASON_DICTIONARY: Array<{
  keywords: string[];
  en: string;
  ur: string;
  bn: string;
}> = [
  { keywords: ['مكافأة تارجت', 'مكافاة تارجت', 'تارجت'], en: 'Target Achievement Bonus', ur: 'ٹارگٹ مکمل کرنے کا بونس', bn: 'টার্গেট অর্জনের বোনাস' },
  { keywords: ['مكافأة', 'مكافاة', 'حافز', 'بونص'], en: 'Performance Reward / Bonus', ur: 'کارکردگی انعام / بونس', bn: 'পারফরম্যান্স বোনাস / পুরস্কার' },
  { keywords: ['غياب بدون عذر', 'غياب'], en: 'Absence Without Excuse', ur: 'بغیر عذر غیر حاضری', bn: 'অজুহাত ছাড়া অনুপস্থিতি' },
  { keywords: ['تأخير', 'تاخير'], en: 'Late Arrival to Shift', ur: 'شفٹ میں تاخیر', bn: 'শিফটে দেরিতে উপস্থিতি' },
  { keywords: ['زي رسمي', 'الزي', 'يونيفورم'], en: 'Uniform Non-Compliance', ur: 'یونیفارم کی پابندی نہ کرنا', bn: 'ইউনিফর্ম না পরা' },
  { keywords: ['خوذة', 'الخوذة', 'خوذه'], en: 'Not Wearing Safety Helmet', ur: 'سیفٹی ہیلمٹ نہ پہننا', bn: 'সেফটি হেলমেট না পরা' },
  { keywords: ['تجاوز السرعة', 'سرعة', 'سرعه'], en: 'Speeding Violation', ur: 'تیز رفتاری کی خلاف ورزی', bn: 'অতিরিক্ত গতি লঙ্ঘন' },
  { keywords: ['قطع إشارة', 'إشارة', 'اشارة'], en: 'Running a Red Light', ur: 'سرخ بتی توڑنا', bn: 'লাল বাতি অমান্য করা' },
  { keywords: ['عكس السير', 'عكس'], en: 'Driving Against Traffic', ur: 'غلط سمت میں ڈرائیونگ', bn: 'উল্টো পথে গাড়ি চালানো' },
  { keywords: ['جوال', 'هاتف'], en: 'Using Phone While Driving', ur: 'ڈرائیونگ کے دوران موبائل استعمال', bn: 'গাড়ি চালানোর সময় মোবাইল ব্যবহার' },
  { keywords: ['وقوف خاطئ', 'وقوف ممنوع', 'وقوف'], en: 'Illegal Parking', ur: 'غلط پارکنگ', bn: 'অবৈধ পার্কিং' },
  { keywords: ['تغيير الزيت', 'الزيت', 'زيت'], en: 'Delayed Oil Change', ur: 'آئل تبدیلی میں تاخیر', bn: 'তেল পরিবর্তনে বিলম্ব' },
  { keywords: ['إهمال', 'اهمال', 'عهدة', 'عهده'], en: 'Custody / Equipment Negligence', ur: 'سامان / موٹرسائیکل میں لاپرواہی', bn: 'সরঞ্জাম / বাইকে অবহেলা' },
  { keywords: ['سلوك', 'شكوى عميل', 'عميل'], en: 'Customer Complaint / Conduct', ur: 'کسٹمر شکایت / رویہ', bn: 'গ্রাহকের অভিযোগ / আচরণ' },
  { keywords: ['حادث', 'تلف', 'أضرار', 'اضرار'], en: 'Vehicle Damage / Accident', ur: 'گاڑی کا نقصان / حادثہ', bn: 'গাড়ির ক্ষতি / দুর্ঘটনা' },
  { keywords: ['رخصة', 'استمارة'], en: 'License / Registration Violation', ur: 'لائسنس / رجسٹریشن کی خلاف ورزی', bn: 'লাইসেন্স / রেজিস্ট্রেশন লঙ্ঘন' },
  { keywords: ['جزاء إداري', 'جزاء اداري', 'جزاء'], en: 'Administrative Penalty', ur: 'انتظامی جرمانہ', bn: 'প্রশাসনিক জরিমানা' },
  { keywords: ['مخالفة مرورية', 'مخالفة مرور', 'مخالفة'], en: 'Traffic Violation', ur: 'ٹریفک خلاف ورزی', bn: 'ট্রাফিক লঙ্ঘন' },
  { keywords: ['خصم'], en: 'Salary Deduction', ur: 'تنخواہ سے کٹوتی', bn: 'বেতন কর্তন' },
];

export function translateViolationReason(
  reason?: string,
  lang: Language = 'ar',
  isPenalty = false
): string {
  const clean = (reason || '').trim();
  if (!clean) {
    if (lang === 'en') return isPenalty ? 'Administrative Penalty' : 'Traffic Violation';
    if (lang === 'ur') return isPenalty ? 'انتظامی جرمانہ' : 'ٹریفک خلاف ورزی';
    if (lang === 'bn') return isPenalty ? 'প্রশাসনিক জরিমানা' : 'ট্রাফিক লঙ্ঘন';
    return isPenalty ? 'جزاء إداري' : 'مخالفة مرورية';
  }
  if (lang === 'ar') return clean;

  const lower = clean.toLowerCase();
  for (const entry of REASON_DICTIONARY) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry[lang] || clean;
    }
  }
  return clean;
}
