import { Language } from '../../../../types/delegate';

export interface RewardCopySet {
  sheetTitlePending: string;
  sheetTitleRevealed: string;
  scratchHint: string;
  scratchProgress: string;
  congratsLabel: string;
  currency: string;
  showToSupervisor: string;
  supervisorNote: string;
  separateFromSalary: string;
  homePendingTitle: string;
  homePendingSub: string;
  homeRevealedTitle: string;
  homeRevealedSub: string;
  closeBtn: string;
  cardIdLabel: string;
}

export const REWARD_COPY: Record<Language, RewardCopySet> = {
  ar: {
    sheetTitlePending: 'مبروك! لديك كرت مكافأة',
    sheetTitleRevealed: 'بطاقة المكافأة الفورية',
    scratchHint: 'اخربش الكرت بإصبعك لكشف المبلغ',
    scratchProgress: 'استمر بالخربشة...',
    congratsLabel: 'مبروك! ربحت مكافأة فورية',
    currency: 'ر.س',
    showToSupervisor: 'اعرض هذه الشاشة للمشرف لصرف المكافأة',
    supervisorNote: 'بعد تأكيد المشرف للصرف ستختفي المكافأة تلقائياً من حسابك',
    separateFromSalary: 'مكافأة فورية مستقلة — لا تدخل ضمن تفاصيل الراتب',
    homePendingTitle: 'لديك كرت مكافأة جديدة!',
    homePendingSub: 'اضغط الآن واخربش الكرت لكشف المبلغ',
    homeRevealedTitle: 'مكافأتك جاهزة للصرف',
    homeRevealedSub: 'اضغط لعرض المكافأة للمشرف واستلامها',
    closeBtn: 'حسناً',
    cardIdLabel: 'رقم الكرت',
  },
  en: {
    sheetTitlePending: 'Congrats! You Have a Reward Card',
    sheetTitleRevealed: 'Instant Reward Voucher',
    scratchHint: 'Scratch the card with your finger to reveal the amount',
    scratchProgress: 'Keep scratching...',
    congratsLabel: 'Congratulations! Instant Bonus',
    currency: 'SAR',
    showToSupervisor: 'Show this screen to your supervisor to claim your reward',
    supervisorNote: 'Once your supervisor confirms payout, this card disappears automatically',
    separateFromSalary: 'Instant standalone reward — separate from salary details',
    homePendingTitle: 'You Have a New Reward Card!',
    homePendingSub: 'Tap now & scratch the card to reveal your amount',
    homeRevealedTitle: 'Your Reward Is Ready to Claim',
    homeRevealedSub: 'Tap to show the amount to your supervisor',
    closeBtn: 'Done',
    cardIdLabel: 'Card ID',
  },
  ur: {
    sheetTitlePending: 'مبارک ہو! آپ کے لیے انعامی کارڈ ہے',
    sheetTitleRevealed: 'فوری انعام کا واؤچر',
    scratchHint: 'رقم دیکھنے کے لیے انگلی سے کارڈ کو کھرچیں',
    scratchProgress: 'کھرچتے رہیں...',
    congratsLabel: 'مبارک ہو! فوری انعام',
    currency: 'ریال',
    showToSupervisor: 'انعام حاصل کرنے کے لیے یہ اسکرین سپروائزر کو دکھائیں',
    supervisorNote: 'سپروائزر کی تصدیق کے بعد یہ کارڈ خود بخود آپ کے اکاؤنٹ سے ہٹ جائے گا',
    separateFromSalary: 'الگ فوری انعام — تنخواہ کی تفصیلات میں شامل نہیں',
    homePendingTitle: 'آپ کے لیے نیا انعامی کارڈ ہے!',
    homePendingSub: 'رقم دیکھنے کے لیے کارڈ پر کلک کریں اور کھرچیں',
    homeRevealedTitle: 'آپ کا انعام وصولی کے لیے تیار ہے',
    homeRevealedSub: 'سپروائزر کو دکھانے کے لیے کلک کریں',
    closeBtn: 'ٹھیک ہے',
    cardIdLabel: 'کارڈ نمبر',
  },
  bn: {
    sheetTitlePending: 'অভিনন্দন! আপনার জন্য পুরস্কার কার্ড আছে',
    sheetTitleRevealed: 'তাৎক্ষণিক পুরস্কার ভাউচার',
    scratchHint: 'টাকার পরিমাণ দেখতে আঙুল দিয়ে কার্ডটি ঘষুন',
    scratchProgress: 'ঘষতে থাকুন...',
    congratsLabel: 'অভিনন্দন! তাৎক্ষণিক বোনাস',
    currency: 'রিয়াল',
    showToSupervisor: 'পুরস্কার নিতে এই স্ক্রিনটি আপনার সুপারভাইজারকে দেখান',
    supervisorNote: 'সুপারভাইজার পরিশোধ নিশ্চিত করলে এটি আপনার অ্যাকাউন্ট থেকে মুছে যাবে',
    separateFromSalary: 'স্বতন্ত্র পুরস্কার — বেতনের হিসাবের সাথে যুক্ত নয়',
    homePendingTitle: 'আপনার নতুন পুরস্কার কার্ড এসেছে!',
    homePendingSub: 'টাকার পরিমাণ দেখতে এখনই ট্যাপ করে ঘষুন',
    homeRevealedTitle: 'আপনার পুরস্কার নেওয়ার জন্য প্রস্তুত',
    homeRevealedSub: 'সুপারভাইজারকে দেখাতে ট্যাপ করুন',
    closeBtn: 'ঠিক আছে',
    cardIdLabel: 'কার্ড আইডি',
  },
};

export function getRewardCopy(lang?: Language): RewardCopySet {
  return REWARD_COPY[lang || 'ar'] || REWARD_COPY.ar;
}

const DIGIT_MAPS: Record<Language, string[] | null> = {
  ar: ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'],
  ur: ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'],
  bn: ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
  en: null,
};

export function formatRewardAmount(amount: number, lang?: Language): string {
  const base = Number(amount || 0).toLocaleString('en-US');
  const map = DIGIT_MAPS[lang || 'ar'];
  if (!map) return base;
  return base.replace(/[0-9]/g, (d) => map[parseInt(d, 10)] || d);
}
