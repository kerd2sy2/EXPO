import { Language } from '../../../../types/delegate';

export const MONTHLY_ADVANCE_LIMIT = 300;

export interface EmployeeAdvanceItem {
  id: string;
  employee_id: string;
  employee_name?: string;
  type: 'advance' | 'internet_advance' | string;
  amount?: number | null;
  notes?: string;
  deduction_month?: string;
  status: 'pending' | 'approved' | 'disbursed' | 'rejected' | string;
  approved_by_name?: string;
  rejected_by_name?: string;
  approved_at?: string;
  rejected_at?: string;
  disbursement_at?: string;
  disbursed_by_name?: string;
  disbursed_at?: string;
  created_at: string;
}

export interface MyAdvancesSummary {
  monthlyLimit: number;
  usedThisMonth: number;
  remainingThisMonth: number;
  approvedThisMonth: number;
  currentMonth: string;
  advances: EmployeeAdvanceItem[];
}

export interface AdvancesCopy {
  cardTitle: string;
  cardSub: string;
  headerTitle: string;
  limitLabel: string;
  usedLabel: string;
  remainingLabel: string;
  sar: string;
  emptyTitle: string;
  emptySub: string;
  newModalTitle: string;
  amountLabel: string;
  amountPlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  submitBtn: string;
  submittingBtn: string;
  limitReachedTitle: string;
  limitReachedSub: string;
  adminOnlyNote: string;
  invalidAmountErr: string;
  exceedsLimitErr: (rem: number) => string;
  submitFailErr: string;
  successBanner: string;
  statusPending: string;
  statusApproved: string;
  statusDisbursed: string;
  statusRejected: string;
  scheduledLabel: string;
  typeAdvance: string;
  typeInternetAdvance: string;
  deductedNote: string;
  byLabel: string;
}

export const ADVANCES_COPY: Record<Language, AdvancesCopy> = {
  ar: {
    cardTitle: 'طلب سلفة مالية',
    cardSub: 'طلب سلفة مالية أو إنترنت ومتابعة حالتها',
    headerTitle: 'السلف المالية',
    limitLabel: 'الحد الشهري',
    usedLabel: 'المستخدم',
    remainingLabel: 'المتبقي',
    sar: 'ر.س',
    emptyTitle: 'لا توجد سلف مسجلة',
    emptySub: 'يمكنك طلب سلفة جديدة من زر (+) في أعلى الصفحة',
    newModalTitle: 'طلب سلفة مالية جديدة',
    amountLabel: 'مبلغ السلفة (ر.س)',
    amountPlaceholder: 'أدخل المبلغ (حتى 300 ر.س)',
    notesLabel: 'سبب الطلب / ملاحظات (اختياري)',
    notesPlaceholder: 'اكتب ملاحظة مختصرة إن وجدت...',
    submitBtn: 'إرسال طلب السلفة',
    submittingBtn: 'جاري الإرسال...',
    limitReachedTitle: 'تم استنفاد الحد الشهري (300 ر.س)',
    limitReachedSub: 'لا يمكن طلب سلفة إضافية هذا الشهر — يمكن للإدارة فقط زيادة المبلغ.',
    adminOnlyNote: 'الحد الأقصى 300 ر.س شهرياً (يمكن للإدارة فقط زيادة المبلغ)',
    invalidAmountErr: 'يرجى إدخال مبلغ صحيح أكبر من صفر',
    exceedsLimitErr: (rem) => `الحد الأقصى المتبقي لك هذا الشهر هو ${rem} ر.س فقط`,
    submitFailErr: 'تعذر إرسال طلب السلفة، حاول مرة أخرى',
    successBanner: 'تم إرسال طلب السلفة للإدارة بنجاح',
    statusPending: 'قيد المراجعة',
    statusApproved: 'موافق عليها — بانتظار الصرف',
    statusDisbursed: 'تم الصرف',
    statusRejected: 'مرفوضة',
    scheduledLabel: 'موعد الصرف:',
    typeAdvance: 'سلفة مالية',
    typeInternetAdvance: 'سلفة إنترنت',
    deductedNote: 'مخصومة من الراتب المتوقع',
    byLabel: 'بواسطة:',
  },
  en: {
    cardTitle: 'Financial Advance',
    cardSub: 'Request a cash or internet advance',
    headerTitle: 'Financial Advances',
    limitLabel: 'Monthly Limit',
    usedLabel: 'Used',
    remainingLabel: 'Remaining',
    sar: 'SAR',
    emptyTitle: 'No Advances Yet',
    emptySub: 'Tap the (+) button at the top to request a new advance',
    newModalTitle: 'Request Financial Advance',
    amountLabel: 'Advance Amount (SAR)',
    amountPlaceholder: 'Enter amount (up to 300 SAR)',
    notesLabel: 'Reason / Notes (Optional)',
    notesPlaceholder: 'Add a short note if needed...',
    submitBtn: 'Submit Request',
    submittingBtn: 'Submitting...',
    limitReachedTitle: 'Monthly Limit Reached (300 SAR)',
    limitReachedSub: 'You have used your 300 SAR monthly allowance. Only management can increase it.',
    adminOnlyNote: 'Max 300 SAR/month (only management can increase the amount)',
    invalidAmountErr: 'Please enter a valid amount greater than 0',
    exceedsLimitErr: (rem) => `Your remaining allowance this month is ${rem} SAR`,
    submitFailErr: 'Failed to submit advance request, please try again',
    successBanner: 'Advance request sent to management',
    statusPending: 'Pending',
    statusApproved: 'Approved — Awaiting Disbursement',
    statusDisbursed: 'Disbursed',
    statusRejected: 'Rejected',
    scheduledLabel: 'Scheduled:',
    typeAdvance: 'Financial Advance',
    typeInternetAdvance: 'Internet Advance',
    deductedNote: 'Deducted from expected salary',
    byLabel: 'By:',
  },
  ur: {
    cardTitle: 'مالی پیشگی (سلفہ)',
    cardSub: 'مالی یا انٹرنیٹ پیشگی کی درخواست کریں',
    headerTitle: 'مالی پیشگی',
    limitLabel: 'ماہانہ حد',
    usedLabel: 'استعمال شدہ',
    remainingLabel: 'باقی',
    sar: 'ریال',
    emptyTitle: 'کوئی پیشگی ریکارڈ نہیں',
    emptySub: 'نئی درخواست کے لیے اوپر (+) بٹن دبائیں',
    newModalTitle: 'نئی مالی پیشگی کی درخواست',
    amountLabel: 'رقم (ریال)',
    amountPlaceholder: 'رقم درج کریں (زیادہ سے زیادہ 300)',
    notesLabel: 'وجہ / نوٹ (اختیاری)',
    notesPlaceholder: 'مختصر نوٹ لکھیں...',
    submitBtn: 'درخواست بھیجیں',
    submittingBtn: 'بھیجا جا رہا ہے...',
    limitReachedTitle: 'ماہانہ حد مکمل ہو گئی (300 ریال)',
    limitReachedSub: 'صرف انتظامیہ رقم بڑھا سکتی ہے۔',
    adminOnlyNote: 'زیادہ سے زیادہ 300 ریال ماہانہ (صرف انتظامیہ بڑھا سکتی ہے)',
    invalidAmountErr: 'براہ کرم درست رقم درج کریں',
    exceedsLimitErr: (rem) => `اس ماہ آپ کی باقی حد ${rem} ریال ہے`,
    submitFailErr: 'درخواست بھیجنے میں ناکامی',
    successBanner: 'پیشگی کی درخواست کامیابی سے بھیج دی گئی',
    statusPending: 'زیر جائزہ',
    statusApproved: 'منظور — ادائیگی باقی',
    statusDisbursed: 'ادا کر دی گئی',
    statusRejected: 'مسترد',
    scheduledLabel: 'ادائیگی کا وقت:',
    typeAdvance: 'مالی پیشگی',
    typeInternetAdvance: 'انٹرنیٹ پیشگی',
    deductedNote: 'متوقع تنخواہ سے منہا',
    byLabel: 'بذریعہ:',
  },
  bn: {
    cardTitle: 'আর্থিক অগ্রিম',
    cardSub: 'আর্থিক বা ইন্টারনেট অগ্রিমের আবেদন করুন',
    headerTitle: 'আর্থিক অগ্রিম',
    limitLabel: 'মাসিক সীমা',
    usedLabel: 'ব্যবহৃত',
    remainingLabel: 'বাকি',
    sar: 'রিয়াল',
    emptyTitle: 'কোনো অগ্রিম নেই',
    emptySub: 'নতুন আবেদনের জন্য উপরের (+) বাটনে ট্যাপ করুন',
    newModalTitle: 'নতুন আর্থিক অগ্রিমের আবেদন',
    amountLabel: 'অগ্রিম পরিমাণ (রিয়াল)',
    amountPlaceholder: 'পরিমাণ লিখুন (সর্বোচ্চ ৩০০)',
    notesLabel: 'কারণ / নোট (ঐচ্ছিক)',
    notesPlaceholder: 'সংক্ষিপ্ত নোট লিখুন...',
    submitBtn: 'আবেদন পাঠান',
    submittingBtn: 'পাঠানো হচ্ছে...',
    limitReachedTitle: 'মাসিক সীমা পূর্ণ হয়েছে (৩০০ রিয়াল)',
    limitReachedSub: 'শুধুমাত্র ম্যানেজমেন্ট পরিমাণ বাড়াতে পারে।',
    adminOnlyNote: 'সর্বোচ্চ ৩০০ রিয়াল/মাস (শুধুমাত্র ম্যানেজমেন্ট বাড়াতে পারে)',
    invalidAmountErr: 'অনুগ্রহ করে সঠিক পরিমাণ লিখুন',
    exceedsLimitErr: (rem) => `এই মাসে আপনার বাকি সীমা ${rem} রিয়াল`,
    submitFailErr: 'আবেদন পাঠানো যায়নি',
    successBanner: 'অগ্রিমের আবেদন সফলভাবে পাঠানো হয়েছে',
    statusPending: 'অপেক্ষমাণ',
    statusApproved: 'অনুমোদিত — প্রদানের অপেক্ষায়',
    statusDisbursed: 'প্রদান সম্পন্ন',
    statusRejected: 'প্রত্যাখ্যাত',
    scheduledLabel: 'প্রদানের সময়:',
    typeAdvance: 'আর্থিক অগ্রিম',
    typeInternetAdvance: 'ইন্টারনেট অগ্রিম',
    deductedNote: 'প্রত্যাশিত বেতন থেকে কর্তন',
    byLabel: 'দ্বারা:',
  },
};

export const ADVANCE_STEP_COPY: Record<
  Language,
  {
    chooseTitle: string;
    personalTitle: string;
    personalDesc: string;
    internetTitle: string;
    internetDesc: string;
    internetUsedBadge: string;
    chooseAmountLabel: string;
    selectAmountErr: string;
    internetFixedNote: string;
    screenshotLabel: string;
    pickScreenshotBtn: string;
    screenshotRequiredErr: string;
    uploadingScreenshot: string;
  }
> = {
  ar: {
    chooseTitle: 'اختر نوع السلفة',
    personalTitle: 'سلفة شخصية',
    personalDesc: 'تُخصم من الراتب عند الصرف',
    internetTitle: 'سلفة نت',
    internetDesc: '100 ر.س — لا تُخصم من الراتب (تتطلب سكرين شوت بانتهاء الباقة)',
    internetUsedBadge: 'تم طلبها هذا الشهر',
    chooseAmountLabel: 'اختر مبلغ السلفة (فئات صحيحة فقط)',
    selectAmountErr: 'يرجى اختيار فئة المبلغ أولاً',
    internetFixedNote: 'قيمة سلفة النت 100 ر.س لهذا الشهر — لا تُخصم من الراتب',
    screenshotLabel: 'إرفاق سكرين شوت يثبت انتهاء باقة الإنترنت *',
    pickScreenshotBtn: 'اختيار صورة السكرين شوت من المعرض',
    screenshotRequiredErr: 'يرجى إرفاق صورة السكرين شوت أولاً',
    uploadingScreenshot: 'جاري رفع السكرين شوت...',
  },
  en: {
    chooseTitle: 'Select Advance Type',
    personalTitle: 'Personal Advance',
    personalDesc: 'Deducted from salary when disbursed',
    internetTitle: 'Internet Advance',
    internetDesc: '100 SAR — NOT deducted from salary (requires screenshot proof)',
    internetUsedBadge: 'Already requested this month',
    chooseAmountLabel: 'Choose Advance Amount (Fixed Denominations)',
    selectAmountErr: 'Please choose an amount first',
    internetFixedNote: 'Internet advance is 100 SAR for this month — NOT deducted from salary',
    screenshotLabel: 'Attach screenshot showing depleted internet package *',
    pickScreenshotBtn: 'Choose Screenshot from Gallery',
    screenshotRequiredErr: 'Please attach the internet screenshot first',
    uploadingScreenshot: 'Uploading screenshot...',
  },
  ur: {
    chooseTitle: 'سلفہ کی قسم منتخب کریں',
    personalTitle: 'ذاتی پیشگی (سلفہ)',
    personalDesc: 'ادائیگی پر تنخواہ سے منہا',
    internetTitle: 'انٹرنیٹ پیشگی',
    internetDesc: '100 ریال — تنخواہ سے منہا نہیں (اسکرین شاٹ لازمی)',
    internetUsedBadge: 'اس ماہ درخواست ہو چکی ہے',
    chooseAmountLabel: 'رقم منتخب کریں (صرف مقررہ فئات)',
    selectAmountErr: 'براہ کرم پہلے رقم منتخب کریں',
    internetFixedNote: 'انٹرنیٹ پیشگی 100 ریال — تنخواہ سے منہا نہیں ہوگی',
    screenshotLabel: 'انٹرنیٹ ختم ہونے کا اسکرین شاٹ منسلک کریں *',
    pickScreenshotBtn: 'گیلری سے اسکرین شاٹ منتخب کریں',
    screenshotRequiredErr: 'براہ کرم پہلے اسکرین شاٹ منسلک کریں',
    uploadingScreenshot: 'اسکرین شاٹ اپ لوڈ ہو رہا ہے...',
  },
  bn: {
    chooseTitle: 'অগ্রিমের ধরন নির্বাচন করুন',
    personalTitle: 'ব্যক্তিগত অগ্রিম',
    personalDesc: 'প্রদানের পর বেতন থেকে কর্তন',
    internetTitle: 'ইন্টারনেট অগ্রিম',
    internetDesc: '১০০ রিয়াল — বেতন থেকে কর্তন নয় (স্ক্রিনশট আবশ্যক)',
    internetUsedBadge: 'এই মাসে আবেদন করা হয়েছে',
    chooseAmountLabel: 'পরিমাণ নির্বাচন করুন (নির্দিষ্ট অংক)',
    selectAmountErr: 'অনুগ্রহ করে প্রথমে পরিমাণ নির্বাচন করুন',
    internetFixedNote: 'ইন্টারনেট অগ্রিম ১০০ রিয়াল — বেতন থেকে কর্তন হবে না',
    screenshotLabel: 'ইন্টারনেট শেষ হওয়ার স্ক্রিনশট সংযুক্ত করুন *',
    pickScreenshotBtn: 'গ্যালারি থেকে স্ক্রিনশট নিন',
    screenshotRequiredErr: 'অনুগ্রহ করে প্রথমে স্ক্রিনশট সংযুক্ত করুন',
    uploadingScreenshot: 'স্ক্রিনশট আপলোড হচ্ছে...',
  },
};

export function getAdvanceStatusMeta(status: string, copy: AdvancesCopy) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'disbursed') return { label: copy.statusDisbursed, color: '#059669', bg: 'rgba(16, 185, 129, 0.14)' };
  if (s === 'approved') return { label: copy.statusApproved, color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)' };
  if (s === 'rejected') return { label: copy.statusRejected, color: '#dc2626', bg: 'rgba(239, 68, 68, 0.14)' };
  return { label: copy.statusPending, color: '#d97706', bg: 'rgba(245, 158, 11, 0.14)' };
}

export function formatAdvanceDate(iso: string | undefined, lang: Language): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export function isAdvanceApprovedForMonth(item: EmployeeAdvanceItem, year: number, monthZeroIdx: number): boolean {
  if (!item || String(item.status || '').toLowerCase() !== 'disbursed') return false;
  const amt = Number(item.amount) || 0;
  if (amt <= 0) return false;
  const monthKey = `${year}-${String(monthZeroIdx + 1).padStart(2, '0')}`;
  if (item.deduction_month && item.deduction_month.trim()) {
    return item.deduction_month.trim() === monthKey;
  }
  if (!item.created_at) return false;
  const d = new Date(item.created_at);
  return !isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === monthZeroIdx;
}
