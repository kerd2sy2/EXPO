import { Language } from '../../../../types/delegate';

export interface SalaryDetailsCopy {
  title: string;
  netLabel: string;
  ordersSection: string;
  approvedOrders: string;
  pendingOrders: string;
  pendingHint: string;
  ratePerOrder: string;
  grossTotal: string;
  deductionsSection: string;
  noDeductions: string;
  totalDeductions: string;
  advancesSection: string;
  noAdvances: string;
  totalAdvancesDeducted: string;
  notDeductedBadge: string;
  monthPrefix: string;
  sar: string;
  orderUnit: string;
  targetBadge: string;
  beforeTargetBadge: string;
  violationFallback: string;
}

export const SALARY_DETAILS_COPY: Record<Language, SalaryDetailsCopy> = {
  ar: {
    title: 'تفاصيل الراتب المتوقع',
    netLabel: 'صافي الراتب المتوقع هذا الشهر',
    ordersSection: 'أرباح الطلبات المعتمدة',
    approvedOrders: 'الطلبات المعتمدة',
    pendingOrders: 'طلبات قيد المراجعة',
    pendingHint: 'تُضاف تلقائياً بعد اعتماد المشرف',
    ratePerOrder: 'سعر الطلب',
    grossTotal: 'إجمالي أرباح الطلبات',
    deductionsSection: 'الخصومات والمخالفات المطبقة',
    noDeductions: 'لا توجد خصومات على راتب هذا الشهر',
    totalDeductions: 'إجمالي الخصومات',
    advancesSection: 'السلف المالية',
    noAdvances: 'لا توجد سلف مصروفة هذا الشهر',
    totalAdvancesDeducted: 'إجمالي السلف المخصومة',
    notDeductedBadge: 'لا تُخصم من الراتب',
    monthPrefix: 'شهر',
    sar: 'ر.س',
    orderUnit: 'طلب',
    targetBadge: 'شريحة 6 ر.س / طلب (تم تحقيق التارجت)',
    beforeTargetBadge: 'شريحة 5 ر.س / طلب (ترتفع إلى 6 عند 460 طلب)',
    violationFallback: 'خصم مخالفة / جزاء',
  },
  en: {
    title: 'Expected Salary Breakdown',
    netLabel: 'Net Expected Salary This Month',
    ordersSection: 'Approved Orders Earnings',
    approvedOrders: 'Approved Orders',
    pendingOrders: 'Pending Review Orders',
    pendingHint: 'Added automatically after supervisor approval',
    ratePerOrder: 'Rate per Order',
    grossTotal: 'Gross Orders Earnings',
    deductionsSection: 'Applied Deductions & Penalties',
    noDeductions: 'No deductions applied this month',
    totalDeductions: 'Total Deductions',
    advancesSection: 'Financial Advances',
    noAdvances: 'No disbursed advances this month',
    totalAdvancesDeducted: 'Total Deducted Advances',
    notDeductedBadge: 'Not deducted from salary',
    monthPrefix: 'Month',
    sar: 'SAR',
    orderUnit: 'orders',
    targetBadge: '6 SAR / order (Target Achieved)',
    beforeTargetBadge: '5 SAR / order (Upgrades to 6 at 460 orders)',
    violationFallback: 'Penalty Deduction',
  },
  ur: {
    title: 'متوقع تنخواہ کی تفصیلات',
    netLabel: 'اس ماہ کی خالص متوقع تنخواہ',
    ordersSection: 'منظور شدہ آرڈرز کی کمائی',
    approvedOrders: 'منظور شدہ آرڈرز',
    pendingOrders: 'زیر جائزہ آرڈرز',
    pendingHint: 'سپروائزر کی منظوری کے بعد شامل ہوں گے',
    ratePerOrder: 'فی آرڈر ریٹ',
    grossTotal: 'آرڈرز کی کل کمائی',
    deductionsSection: 'لاگو کٹوتیاں اور جرمانے',
    noDeductions: 'اس ماہ کوئی کٹوتی نہیں ہے',
    totalDeductions: 'کل کٹوتیاں',
    advancesSection: 'مالی پیشگی (سلفہ)',
    noAdvances: 'اس ماہ کوئی پیشگی رقم نہیں ملی',
    totalAdvancesDeducted: 'کل منہا شدہ پیشگی',
    notDeductedBadge: 'تنخواہ سے منہا نہیں',
    monthPrefix: 'ماہ',
    sar: 'ریال',
    orderUnit: 'آرڈر',
    targetBadge: '6 ریال / آرڈر (ٹارگٹ مکمل)',
    beforeTargetBadge: '5 ریال / آرڈر (460 پر 6 ریال)',
    violationFallback: 'جرمانہ کٹوتی',
  },
  bn: {
    title: 'প্রত্যাশিত বেতনের বিবরণ',
    netLabel: 'এই মাসের নিট প্রত্যাশিত বেতন',
    ordersSection: 'অনুমোদিত অর্ডার আয়',
    approvedOrders: 'অনুমোদিত অর্ডার',
    pendingOrders: 'পর্যালোচনাধীন অর্ডার',
    pendingHint: 'সুপারভাইজার অনুমোদনের পর যোগ হবে',
    ratePerOrder: 'প্রতি অর্ডার রেট',
    grossTotal: 'মোট অর্ডার আয়',
    deductionsSection: 'প্রযোজ্য কর্তন ও জরিমানা',
    noDeductions: 'এই মাসে কোনো কর্তন নেই',
    totalDeductions: 'মোট কর্তন',
    advancesSection: 'আর্থিক অগ্রিম',
    noAdvances: 'এই মাসে কোনো অগ্রিম প্রদান হয়নি',
    totalAdvancesDeducted: 'মোট কর্তনকৃত অগ্রিম',
    notDeductedBadge: 'বেতন থেকে কর্তন নয়',
    monthPrefix: 'মাস',
    sar: 'রিয়াল',
    orderUnit: 'অর্ডার',
    targetBadge: '6 রিয়াল / অর্ডার (টার্গেট অর্জিত)',
    beforeTargetBadge: '5 রিয়াল / অর্ডার (460 এ 6 রিয়াল)',
    violationFallback: 'জরিমানা কর্তন',
  },
};
