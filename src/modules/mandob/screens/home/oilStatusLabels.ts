import { Language } from '../../../../types/delegate';

export interface OilStatusLabels {
  title: string;
  brokenBadge: string;
  cycleNote: string;
  dueNow: string;
  brokenDue: string;
  oneDay: string;
  twoDays: string;
  manyDays: (d: number) => string;
  kmRemaining: (km: string) => string;
  kmUnit: string;
  drivenLabel: string;
  passedLabel: string;
  remainingLabel: string;
  daysUnit: string;
  everyKm: (km: string) => string;
  noBikeAssigned: string;
  noBikeSub: string;
}

export const OIL_LABELS: Record<Language, OilStatusLabels> = {
  ar: {
    title: 'متابعة غيار الزيت',
    brokenBadge: 'يغيّر كل 4 أيام',
    cycleNote: 'الدورة: كل 4 أيام',
    dueNow: 'يجب تغيير الزيت الآن — تواصل مع المشرف',
    brokenDue: 'اليوم موعد تغيير الزيت للدباب',
    oneDay: 'فاضل يوم واحد على غيار الزيت',
    twoDays: 'فاضل يومان على غيار الزيت',
    manyDays: (d) => `فاضل ${d} أيام على غيار الزيت`,
    kmRemaining: (km) => `فاضل ${km} كم على غيار الزيت`,
    kmUnit: 'كم',
    drivenLabel: 'مشيت',
    passedLabel: 'مر',
    remainingLabel: 'فاضل',
    daysUnit: 'يوم',
    everyKm: (km) => `يغيّر كل ${km} كم`,
    noBikeAssigned: 'لا يوجد دباب مربوط',
    noBikeSub: 'سيظهر تتبع الزيت تلقائياً عند ربط دباب',
  },
  en: {
    title: 'Oil Change Tracker',
    brokenBadge: 'Change every 4 days',
    cycleNote: 'Cycle: Every 4 days',
    dueNow: 'Oil change due now — contact supervisor',
    brokenDue: 'Oil change is due today',
    oneDay: '1 day left for oil change',
    twoDays: '2 days left for oil change',
    manyDays: (d) => `${d} days left for oil change`,
    kmRemaining: (km) => `${km} KM left for oil change`,
    kmUnit: 'KM',
    drivenLabel: 'Driven',
    passedLabel: 'Passed',
    remainingLabel: 'Remaining',
    daysUnit: 'days',
    everyKm: (km) => `Change every ${km} KM`,
    noBikeAssigned: 'No bike assigned',
    noBikeSub: 'Oil tracking appears once a bike is assigned',
  },
  ur: {
    title: 'آئل چینج کی پیروی',
    brokenBadge: 'ہر 4 دن بعد تبدیلی',
    cycleNote: 'دورانیہ: ہر 4 دن',
    dueNow: 'ابھی تیل تبدیل کریں — سپروائزر سے رابطہ کریں',
    brokenDue: 'آج تیل تبدیل کرنے کا دن ہے',
    oneDay: 'تیل تبدیل کرنے میں 1 دن باقی ہے',
    twoDays: 'تیل تبدیل کرنے میں 2 دن باقی ہیں',
    manyDays: (d) => `تیل تبدیل کرنے میں ${d} دن باقی ہیں`,
    kmRemaining: (km) => `تیل تبدیل کرنے میں ${km} کلومیٹر باقی ہیں`,
    kmUnit: 'کم',
    drivenLabel: 'چلائے',
    passedLabel: 'گزرے',
    remainingLabel: 'باقی',
    daysUnit: 'دن',
    everyKm: (km) => `ہر ${km} کم بعد تبدیلی`,
    noBikeAssigned: 'کوئی موٹر سائیکل مختص نہیں',
    noBikeSub: 'بائیک مختص ہونے پر آئل کی پیروی ظاہر ہوگی',
  },
  bn: {
    title: 'অয়েল চেঞ্জ ট্র্যাকার',
    brokenBadge: 'প্রতি ৪ দিনে পরিবর্তন',
    cycleNote: 'চক্র: প্রতি ৪ দিন',
    dueNow: 'এখনই তেল পরিবর্তন করুন — সুপারভাইজারকে জানান',
    brokenDue: 'আজ তেল পরিবর্তনের দিন',
    oneDay: 'তেল পরিবর্তনে ১ দিন বাকি',
    twoDays: 'তেল পরিবর্তনে ২ দিন বাকি',
    manyDays: (d) => `তেল পরিবর্তনে ${d} দিন বাকি`,
    kmRemaining: (km) => `তেল পরিবর্তনে ${km} কিমি বাকি`,
    kmUnit: 'কিমি',
    drivenLabel: 'চালিয়েছেন',
    passedLabel: 'পার হয়েছে',
    remainingLabel: 'বাকি',
    daysUnit: 'দিন',
    everyKm: (km) => `প্রতি ${km} কিমি পর পরিবর্তন`,
    noBikeAssigned: 'কোনো বাইক নির্ধারিত নেই',
    noBikeSub: 'বাইক নির্ধারিত হলে অয়েল ট্র্যাকিং দেখা যাবে',
  },
};
