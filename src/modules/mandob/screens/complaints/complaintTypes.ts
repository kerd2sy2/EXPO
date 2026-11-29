import { Language } from '../../../../types/delegate';

export type ComplaintProblemKey = 'SALARY' | 'ORDER_DEDUCTION' | 'OTHER';

export interface ComplaintAttachment {
  url: string;
  type: 'image' | 'video';
}

export interface ComplaintHistoryStep {
  type: string;
  title: string;
  details?: string;
  by?: string;
  at: string;
}

export interface ComplaintTicketItem {
  id: string;
  ticket_number: string;
  employee_id?: string;
  violation_id?: string | null;
  subject: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  attachments?: string;
  resolution?: string;
  replied_by_name?: string;
  replied_at?: string;
  history_log?: string;
  created_at: string;
  updated_at?: string;
}

export interface ComplaintProblemOption {
  key: ComplaintProblemKey;
  backendCategory: 'FINANCIAL' | 'OPERATIONAL' | 'VEHICLE' | 'OTHER';
  icon: 'cash-outline' | 'receipt-outline' | 'help-circle-outline';
  subjectAr: string;
  labels: Record<Language, string>;
}

export const COMPLAINT_PROBLEM_OPTIONS: ComplaintProblemOption[] = [
  {
    key: 'SALARY',
    backendCategory: 'FINANCIAL',
    icon: 'cash-outline',
    subjectAr: 'شكوى الراتب',
    labels: { ar: 'الراتب', en: 'Salary', ur: 'تنخواہ', bn: 'বেতন' },
  },
  {
    key: 'ORDER_DEDUCTION',
    backendCategory: 'FINANCIAL',
    icon: 'receipt-outline',
    subjectAr: 'شكوى خصم قيمة طلب',
    labels: { ar: 'خصم قيمة طلب', en: 'Order Deduction', ur: 'آرڈر کٹوتی', bn: 'অর্ডার কর্তন' },
  },
  {
    key: 'OTHER',
    backendCategory: 'OTHER',
    icon: 'help-circle-outline',
    subjectAr: 'شكوى أخرى',
    labels: { ar: 'أخرى', en: 'Other', ur: 'دیگر', bn: 'অন্যান্য' },
  },
];

export interface ComplaintsCopy {
  cardTitle: string;
  cardSub: string;
  newComplaintTitle: string;
  selectIssueLabel: string;
  selectIssuePlaceholder: string;
  attachmentsLabel: string;
  addMediaBtn: string;
  uploadingMediaBtn: string;
  videoTag: string;
  detailsLabel: string;
  detailsPlaceholder: string;
  submitBtn: string;
  submittingBtn: string;
  emptyIssueErr: string;
  emptyDetailsErr: string;
  submitFailErr: string;
  successTitle: string;
  cooldownTitle: string;
  cooldownDesc: string;
  emptyTitle: string;
  emptySub: string;
  detailModalTitle: string;
  complaintTextLabel: string;
  adminReplyLabel: string;
  repliedByLabel: string;
  noReplyYet: string;
  eventsTitle: string;
  repliedChipPrefix: string;
  closeBtn: string;
  statusOpen: string;
  statusInProgress: string;
  statusResolved: string;
  statusClosed: string;
  hourUnit: string;
  minuteUnit: string;
  andWord: string;
}

export const COMPLAINTS_COPY: Record<Language, ComplaintsCopy> = {
  ar: {
    cardTitle: 'الشكاوى',
    cardSub: 'تقديم شكوى أو متابعة الردود',
    newComplaintTitle: 'تقديم شكوى جديدة',
    selectIssueLabel: 'نوع الشكوى',
    selectIssuePlaceholder: 'اختر نوع الشكوى من القائمة...',
    attachmentsLabel: 'المرفقات (صور أو فيديوهات - اختياري)',
    addMediaBtn: 'إرفاق صورة / فيديو',
    uploadingMediaBtn: 'جاري رفع المرفقات...',
    videoTag: 'فيديو',
    detailsLabel: 'تفاصيل الشكوى',
    detailsPlaceholder: 'اكتب تفاصيل المشكلة بوضوح ليتم التعامل معها بسرعة...',
    submitBtn: 'إرسال الشكوى',
    submittingBtn: 'جاري الإرسال...',
    emptyIssueErr: 'يرجى اختيار نوع المشكلة أولاً',
    emptyDetailsErr: 'يرجى كتابة تفاصيل الشكوى أولاً',
    submitFailErr: 'تعذر إرسال الشكوى، يرجى المحاولة مرة أخرى',
    successTitle: 'تم إرسال الشكوى وإنشاء التذكرة بنجاح',
    cooldownTitle: 'يمكنك تقديم شكوى واحدة كل 24 ساعة',
    cooldownDesc: 'المتبقي قبل إمكانية تقديم شكوى جديدة:',
    emptyTitle: 'لا توجد شكاوى مسجلة',
    emptySub: 'يمكنك إضافة شكوى جديدة من زر (+) في أعلى الصفحة',
    detailModalTitle: 'تفاصيل الشكوى والأحداث',
    complaintTextLabel: 'تفاصيل الشكوى',
    adminReplyLabel: 'رد الإدارة',
    repliedByLabel: 'تم الرد بواسطة:',
    noReplyYet: 'بانتظار رد الإدارة على شكواك',
    eventsTitle: 'سجل الأحداث',
    repliedChipPrefix: 'رد من:',
    closeBtn: 'إغلاق',
    statusOpen: 'مفتوحة',
    statusInProgress: 'قيد المعالجة',
    statusResolved: 'تم الحل',
    statusClosed: 'مغلقة',
    hourUnit: 'ساعة',
    minuteUnit: 'دقيقة',
    andWord: 'و',
  },
  en: {
    cardTitle: 'Complaints',
    cardSub: 'Submit a complaint or track replies',
    newComplaintTitle: 'Submit New Complaint',
    selectIssueLabel: 'Complaint Type',
    selectIssuePlaceholder: 'Select complaint type...',
    attachmentsLabel: 'Attachments (Photos or Videos - Optional)',
    addMediaBtn: 'Attach Media',
    uploadingMediaBtn: 'Uploading attachments...',
    videoTag: 'Video',
    detailsLabel: 'Complaint Details',
    detailsPlaceholder: 'Describe your issue clearly so management can assist quickly...',
    submitBtn: 'Submit Complaint',
    submittingBtn: 'Submitting...',
    emptyIssueErr: 'Please select an issue type first',
    emptyDetailsErr: 'Please enter the complaint details first',
    submitFailErr: 'Failed to submit complaint, please try again',
    successTitle: 'Complaint submitted & ticket created',
    cooldownTitle: 'You can submit 1 complaint every 24 hours',
    cooldownDesc: 'Time remaining before your next complaint:',
    emptyTitle: 'No Complaints Yet',
    emptySub: 'Tap the (+) button at the top to submit a new complaint',
    detailModalTitle: 'Complaint Details & Events',
    complaintTextLabel: 'Complaint Details',
    adminReplyLabel: 'Management Reply',
    repliedByLabel: 'Replied by:',
    noReplyYet: 'Waiting for management reply',
    eventsTitle: 'Events Timeline',
    repliedChipPrefix: 'Reply by:',
    closeBtn: 'Close',
    statusOpen: 'Open',
    statusInProgress: 'In Progress',
    statusResolved: 'Resolved',
    statusClosed: 'Closed',
    hourUnit: 'h',
    minuteUnit: 'm',
    andWord: '',
  },
  ur: {
    cardTitle: 'شکایات',
    cardSub: 'شکایت درج کریں یا جواب دیکھیں',
    newComplaintTitle: 'نئی شکایت درج کریں',
    selectIssueLabel: 'شکایت کی قسم',
    selectIssuePlaceholder: 'فہرست سے قسم منتخب کریں...',
    attachmentsLabel: 'منسلکات (تصاویر یا ویڈیوز - اختیاری)',
    addMediaBtn: 'تصاویر یا ویڈیوز منسلک کریں',
    uploadingMediaBtn: 'فائلیں اپ لوڈ ہو رہی ہیں...',
    videoTag: 'ویڈیو',
    detailsLabel: 'شکایت کی تفصیلات',
    detailsPlaceholder: 'اپنا مسئلہ واضح طور پر لکھیں...',
    submitBtn: 'شکایت بھیجیں',
    submittingBtn: 'بھیجا جا رہا ہے...',
    emptyIssueErr: 'براہ کرم پہلے مسئلے کی قسم منتخب کریں',
    emptyDetailsErr: 'براہ کرم پہلے شکایت کی تفصیلات لکھیں',
    submitFailErr: 'شکایت بھیجنے میں ناکامی، دوبارہ کوشش کریں',
    successTitle: 'شکایت بھیج دی گئی اور ٹکٹ بن گیا',
    cooldownTitle: 'آپ ہر 24 گھنٹے میں صرف 1 شکایت درج کر سکتے ہیں',
    cooldownDesc: 'اگلی شکایت کے لیے باقی وقت:',
    emptyTitle: 'کوئی شکایت نہیں ہے',
    emptySub: 'نئی شکایت شامل کرنے کے لیے اوپر (+) بٹن دبائیں',
    detailModalTitle: 'شکایت کی تفصیلات اور مراحل',
    complaintTextLabel: 'شکایت کی تفصیلات',
    adminReplyLabel: 'انتظامیہ کا جواب',
    repliedByLabel: 'جواب دہندہ:',
    noReplyYet: 'انتظامیہ کے جواب کا انتظار ہے',
    eventsTitle: 'مراحل کی تفصیل',
    repliedChipPrefix: 'جواب:',
    closeBtn: 'بند کریں',
    statusOpen: 'کھلا',
    statusInProgress: 'زیر کارروائی',
    statusResolved: 'حل ہو گیا',
    statusClosed: 'بند',
    hourUnit: 'گھنٹے',
    minuteUnit: 'منٹ',
    andWord: 'اور',
  },
  bn: {
    cardTitle: 'অভিযোগ',
    cardSub: 'অভিযোগ জমা দিন বা উত্তর দেখুন',
    newComplaintTitle: 'নতুন অভিযোগ জমা দিন',
    selectIssueLabel: 'অভিযোগের ধরন',
    selectIssuePlaceholder: 'তালিকা থেকে ধরন নির্বাচন করুন...',
    attachmentsLabel: 'সংযুক্তি (ছবি বা ভিডিও - ঐচ্ছিক)',
    addMediaBtn: 'ছবি বা ভিডিও সংযুক্ত করুন',
    uploadingMediaBtn: 'ফাইল আপলোড হচ্ছে...',
    videoTag: 'ভিডিও',
    detailsLabel: 'অভিযোগের বিবরণ',
    detailsPlaceholder: 'আপনার সমস্যাটি স্পষ্টভাবে লিখুন...',
    submitBtn: 'অভিযোগ পাঠান',
    submittingBtn: 'পাঠানো হচ্ছে...',
    emptyIssueErr: 'অনুগ্রহ করে প্রথমে সমস্যার ধরন নির্বাচন করুন',
    emptyDetailsErr: 'অনুগ্রহ করে প্রথমে অভিযোগের বিবরণ লিখুন',
    submitFailErr: 'অভিযোগ পাঠানো যায়নি, আবার চেষ্টা করুন',
    successTitle: 'অভিযোগ জমা হয়েছে এবং টিকিট তৈরি হয়েছে',
    cooldownTitle: 'আপনি প্রতি ২৪ ঘণ্টায় মাত্র ১টি অভিযোগ করতে পারবেন',
    cooldownDesc: 'পরবর্তী অভিযোগের জন্য বাকি সময়:',
    emptyTitle: 'কোনো অভিযোগ নেই',
    emptySub: 'নতুন অভিযোগ করতে উপরের (+) বাটনে ট্যাপ করুন',
    detailModalTitle: 'অভিযোগের বিবরণ ও ধাপসমূহ',
    complaintTextLabel: 'অভিযোগের বিবরণ',
    adminReplyLabel: 'ম্যানেজমেন্টের উত্তর',
    repliedByLabel: 'উত্তর দিয়েছেন:',
    noReplyYet: 'ম্যানেজমেন্টের উত্তরের অপেক্ষায়',
    eventsTitle: 'কার্যক্রমের তালিকা',
    repliedChipPrefix: 'উত্তর:',
    closeBtn: 'বন্ধ করুন',
    statusOpen: 'খোলা',
    statusInProgress: 'চলমান',
    statusResolved: 'সমাধান হয়েছে',
    statusClosed: 'বন্ধ',
    hourUnit: 'ঘণ্টা',
    minuteUnit: 'মিনিট',
    andWord: '',
  },
};

export function formatRemainingCooldown(remainingMs: number, copy: ComplaintsCopy): string {
  const totalMins = Math.max(1, Math.ceil(remainingMs / 60000));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0 && mins > 0) {
    return copy.andWord
      ? `${hours} ${copy.hourUnit} ${copy.andWord} ${mins} ${copy.minuteUnit}`
      : `${hours}${copy.hourUnit} ${mins}${copy.minuteUnit}`;
  }
  if (hours > 0) return `${hours} ${copy.hourUnit}`;
  return `${mins} ${copy.minuteUnit}`;
}

export function getTicketStatusMeta(status: string, copy: ComplaintsCopy) {
  const s = String(status || 'OPEN').toUpperCase();
  if (s === 'IN_PROGRESS') return { label: copy.statusInProgress, color: '#d97706', bg: 'rgba(245, 158, 11, 0.14)' };
  if (s === 'RESOLVED') return { label: copy.statusResolved, color: '#059669', bg: 'rgba(16, 185, 129, 0.14)' };
  if (s === 'CLOSED') return { label: copy.statusClosed, color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' };
  return { label: copy.statusOpen, color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)' };
}

export function parseTicketAttachments(ticket: ComplaintTicketItem): ComplaintAttachment[] {
  if (!ticket?.attachments) return [];
  try {
    const parsed = JSON.parse(ticket.attachments);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.url === 'string' && x.url.trim())
      .map((x) => ({
        url: String(x.url).trim(),
        type: x.type === 'video' ? 'video' : 'image',
      }));
  } catch {
    return [];
  }
}

export function parseTicketEvents(ticket: ComplaintTicketItem): ComplaintHistoryStep[] {
  if (ticket.history_log) {
    try {
      const parsed = JSON.parse(ticket.history_log);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }
  const steps: ComplaintHistoryStep[] = [
    { type: 'CREATED', title: 'تم تقديم الشكوى', details: ticket.subject, at: ticket.created_at },
  ];
  if (ticket.resolution && ticket.resolution.trim()) {
    steps.push({
      type: 'REPLY',
      title: 'رد الإدارة',
      details: ticket.resolution.trim(),
      by: ticket.replied_by_name || 'الإدارة',
      at: ticket.replied_at || ticket.updated_at || ticket.created_at,
    });
  }
  return steps;
}

export function formatComplaintDate(iso: string | undefined, lang: Language): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
