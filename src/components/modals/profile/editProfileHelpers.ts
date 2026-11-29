import { Language } from '../../../types/delegate';

export const COUNTRY_OPTIONS: Array<{ value: string; labels: Record<Language, string> }> = [
  { value: 'بنجلاديش', labels: { ar: 'بنجلاديش', en: 'Bangladesh', ur: 'بنگلہ دیش', bn: 'বাংলাদেশ' } },
  { value: 'باكستان', labels: { ar: 'باكستان', en: 'Pakistan', ur: 'پاکستان', bn: 'পাকিস্তান' } },
  { value: 'مصري', labels: { ar: 'مصري', en: 'Egypt', ur: 'مصر', bn: 'মিশর' } },
  { value: 'سعودي', labels: { ar: 'سعودي', en: 'Saudi Arabia', ur: 'سعودی عرب', bn: 'সৌদি আরব' } },
];

export const OTHER_COUNTRY_KEY = '__other__';

export interface EditProfileCopy {
  title: string;
  subtitle: string;
  changePhoto: string;
  scanIqama: string;
  scanLicense: string;
  scanning: string;
  scanDone: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  countryLabel: string;
  otherCountry: string;
  otherPlaceholder: string;
  iqamaLabel: string;
  licenseLabel: string;
  dobLabel: string;
  yearPh: string;
  monthPh: string;
  dayPh: string;
  saveBtn: string;
  errDate: string;
  errFail: string;
}

export const EDIT_PROFILE_COPY: Record<Language, EditProfileCopy> = {
  ar: {
    title: 'تعديل البيانات الشخصية',
    subtitle: 'يمكنك مسح الإقامة أو الرخصة للتعبئة التلقائية وتعديل أي خطأ',
    changePhoto: 'تغيير الصورة',
    scanIqama: 'مسح الإقامة',
    scanLicense: 'مسح الرخصة',
    scanning: 'جارٍ القراءة...',
    scanDone: 'تم استخراج البيانات تلقائياً، يمكنك مراجعتها وتعديلها',
    nameLabel: 'الاسم',
    namePlaceholder: 'اكتب اسمك...',
    phoneLabel: 'رقم الهاتف',
    phonePlaceholder: '05XXXXXXXX',
    countryLabel: 'البلد / الجنسية',
    otherCountry: 'دولة أخرى',
    otherPlaceholder: 'اكتب اسم الدولة...',
    iqamaLabel: 'تاريخ انتهاء الإقامة',
    licenseLabel: 'تاريخ انتهاء الرخصة',
    dobLabel: 'تاريخ الميلاد',
    yearPh: 'السنة',
    monthPh: 'الشهر',
    dayPh: 'اليوم',
    saveBtn: 'حفظ البيانات',
    errDate: 'يرجى إدخال تاريخ صحيح (السنة والشهر واليوم)',
    errFail: 'تعذر حفظ البيانات، حاول مرة أخرى',
  },
  en: {
    title: 'Edit Personal Data',
    subtitle: 'Scan Iqama or License to auto-fill, or edit any field',
    changePhoto: 'Change Photo',
    scanIqama: 'Scan Iqama',
    scanLicense: 'Scan License',
    scanning: 'Scanning...',
    scanDone: 'Data extracted automatically. You can review or edit it.',
    nameLabel: 'Name in English',
    namePlaceholder: 'Enter your name in English...',
    phoneLabel: 'Phone Number',
    phonePlaceholder: '05XXXXXXXX',
    countryLabel: 'Country / Nationality',
    otherCountry: 'Other Country',
    otherPlaceholder: 'Enter country name...',
    iqamaLabel: 'Iqama Expiry Date',
    licenseLabel: 'License Expiry Date',
    dobLabel: 'Date of Birth',
    yearPh: 'Year',
    monthPh: 'Month',
    dayPh: 'Day',
    saveBtn: 'Save Changes',
    errDate: 'Please enter a valid date (Year, Month, Day)',
    errFail: 'Could not save changes, please try again',
  },
  ur: {
    title: 'ذاتی معلومات میں ترمیم',
    subtitle: 'اقامہ یا لائسنس اسکین کریں یا خود ترمیم کریں',
    changePhoto: 'تصویر بدلیں',
    scanIqama: 'اقامہ اسکین',
    scanLicense: 'لائسنس اسکین',
    scanning: 'اسکین ہو رہا ہے...',
    scanDone: 'معلومات خودکار طریقے سے درج ہو گئیں، آپ ترمیم کر سکتے ہیں',
    nameLabel: 'اردو میں نام',
    namePlaceholder: 'اپنا نام اردو میں لکھیں...',
    phoneLabel: 'فون نمبر',
    phonePlaceholder: '05XXXXXXXX',
    countryLabel: 'ملک / قومیت',
    otherCountry: 'دوسرا ملک',
    otherPlaceholder: 'ملک کا نام لکھیں...',
    iqamaLabel: 'اقامہ کی میعاد',
    licenseLabel: 'لائسنس کی میعاد',
    dobLabel: 'تاریخ پیدائش',
    yearPh: 'سال',
    monthPh: 'مہینہ',
    dayPh: 'دن',
    saveBtn: 'معلومات محفوظ کریں',
    errDate: 'براہ کرم درست تاریخ درج کریں',
    errFail: 'معلومات محفوظ نہیں ہو سکیں، دوبارہ کوشش کریں',
  },
  bn: {
    title: 'ব্যক্তিগত তথ্য সম্পাদনা',
    subtitle: 'ইকামা বা লাইসেন্স স্ক্যান করুন বা নিজে সম্পাদনা করুন',
    changePhoto: 'ছবি পরিবর্তন',
    scanIqama: 'ইকামা স্ক্যান',
    scanLicense: 'লাইসেন্স স্ক্যান',
    scanning: 'স্ক্যান হচ্ছে...',
    scanDone: 'তথ্য স্বয়ংক্রিয়ভাবে পূরণ হয়েছে, আপনি সম্পাদনা করতে পারেন',
    nameLabel: 'বাংলায় নাম',
    namePlaceholder: 'বাংলায় আপনার নাম লিখুন...',
    phoneLabel: 'ফোন নম্বর',
    phonePlaceholder: '05XXXXXXXX',
    countryLabel: 'দেশ / জাতীয়তা',
    otherCountry: 'অন্যান্য দেশ',
    otherPlaceholder: 'দেশের নাম লিখুন...',
    iqamaLabel: 'ইকামার মেয়াদ শেষ',
    licenseLabel: 'লাইসেন্সের মেয়াদ শেষ',
    dobLabel: 'জন্ম তারিখ',
    yearPh: 'বছর',
    monthPh: 'মাস',
    dayPh: 'দিন',
    saveBtn: 'সংরক্ষণ করুন',
    errDate: 'অনুগ্রহ করে সঠিক তারিখ লিখুন',
    errFail: 'সংরক্ষণ করা যায়নি, আবার চেষ্টা করুন',
  },
};

export const splitDateParts = (raw?: string | null): { y: string; m: string; d: string } => {
  if (!raw || !/^\d{4}-\d{2}-\d{2}/.test(raw.trim())) return { y: '', m: '', d: '' };
  const [y, m, d] = raw.trim().slice(0, 10).split('-');
  return { y, m, d };
};

export const composeDateParts = (y: string, m: string, d: string): { valid: boolean; value: string } => {
  const cy = y.replace(/[^0-9]/g, '');
  const cm = m.replace(/[^0-9]/g, '');
  const cd = d.replace(/[^0-9]/g, '');
  if (!cy && !cm && !cd) return { valid: true, value: '' };
  const yn = parseInt(cy, 10);
  const mn = parseInt(cm, 10);
  const dn = parseInt(cd, 10);
  if (cy.length !== 4 || yn < 1940 || yn > 2060 || mn < 1 || mn > 12 || dn < 1 || dn > 31) {
    return { valid: false, value: '' };
  }
  return { valid: true, value: `${cy}-${String(mn).padStart(2, '0')}-${String(dn).padStart(2, '0')}` };
};
