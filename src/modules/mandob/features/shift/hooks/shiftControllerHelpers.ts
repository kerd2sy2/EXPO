import React from 'react';
import { ScrollView } from 'react-native';
import {
  EmployeeProfile,
  WorkSession,
  TabType,
  Language,
} from '../../../../../types/delegate';
import { AlertModalConfig } from '../../../../../components/modals/common/ActionAlert';

export interface UseShiftControllerParams {
  employee: EmployeeProfile | null;
  setEmployee: React.Dispatch<React.SetStateAction<EmployeeProfile | null>>;
  activeSession: WorkSession | null;
  setActiveSession: React.Dispatch<React.SetStateAction<WorkSession | null>>;
  setIsSessionSyncing: React.Dispatch<React.SetStateAction<boolean>>;
  setSubmitting: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentTab: (tab: TabType) => void;
  mainScrollRef: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  setAlertConfig: (config: AlertModalConfig | null) => void;
  setShowPlateScannerModal: (visible: boolean) => void;
  setOilChangeModalState: React.Dispatch<
    React.SetStateAction<{ visible: boolean; bikeNumber: string }>
  >;
  setSelectedHistoryMonthKey: (key: string | null) => void;
  setSelectedHistoryMonthLabel: (label: string | null) => void;
  fetchHistory: (employeeId: string) => Promise<void>;
  lang: Language;
  isRTL: boolean;
  t: any;
  enteredMotorcycle: string;
  setEnteredMotorcycle: React.Dispatch<React.SetStateAction<string>>;
  startKm: string;
  setStartKm: React.Dispatch<React.SetStateAction<string>>;
  startKmImage: string | null;
  setStartKmImage: React.Dispatch<React.SetStateAction<string | null>>;
  startKmImageRef: React.MutableRefObject<string | null>;
  startPlateImage: string | null;
  setStartPlateImage: React.Dispatch<React.SetStateAction<string | null>>;
  startPlateImageRef: React.MutableRefObject<string | null>;
  isPlateConfirmed: boolean;
  setIsPlateConfirmed: React.Dispatch<React.SetStateAction<boolean>>;
  startNotes: string;
  setStartNotes: React.Dispatch<React.SetStateAction<string>>;
  setAutoKmFetched: React.Dispatch<React.SetStateAction<boolean>>;
  isOdometerBroken: boolean;
  setActiveBikeRegistrationImage: React.Dispatch<React.SetStateAction<string | null>>;
  setNeedsOilChange: React.Dispatch<React.SetStateAction<boolean>>;
  isTakingPhotoRef: React.MutableRefObject<boolean>;
  endKm: string;
  setEndKm: React.Dispatch<React.SetStateAction<string>>;
  endKmImage: string | null;
  setEndKmImage: React.Dispatch<React.SetStateAction<string | null>>;
  endKmImageRef: React.MutableRefObject<string | null>;
  ordersCount: string;
  setOrdersCount: React.Dispatch<React.SetStateAction<string>>;
  appOrders: Record<string, string>;
  setAppOrders: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  fuelCost: string;
  setFuelCost: React.Dispatch<React.SetStateAction<string>>;
  endNotes: string;
  setEndNotes: React.Dispatch<React.SetStateAction<string>>;
}

export const isBrokenOdometerBike = (
  isOdometerBroken?: boolean,
  bikeNumber?: string
): boolean =>
  Boolean(isOdometerBroken) ||
  Boolean(bikeNumber && (bikeNumber.includes('7569') || bikeNumber.includes('8043')));

export const getDistanceAlertMsg = (lang: Language, dist: number): string => {
  switch (lang) {
    case 'en':
      return `You entered the odometer reading incorrectly, did you really travel ${dist} km?`;
    case 'ur':
      return `آپ نے اوڈومیٹر غلط درج کیا ہے، کیا آپ نے واقعی ${dist} کلومیٹر کا فاصلہ طے کیا ہے؟`;
    case 'bn':
      return `আপনি ওডোমিটার ভুল লিখেছেন, আপনি কি সত্যিই ${dist} কিমি পথ অতিক্রম করেছেন?`;
    default:
      return `لقد كتبت العداد خطأ، هل أنت قطعت ${dist} كم؟`;
  }
};

export const getDistanceAlertTitle = (lang: Language): string => {
  switch (lang) {
    case 'en':
      return 'Odometer Reading Alert';
    case 'ur':
      return 'اوڈومیٹر ریڈنگ الرٹ';
    case 'bn':
      return 'ওডোমিটার সতর্কতা';
    default:
      return 'تنبيه في قراءة العداد';
  }
};

export const getConfirmBtnText = (lang: Language, dist: number): string => {
  switch (lang) {
    case 'en':
      return `Yes, traveled ${dist} km`;
    case 'ur':
      return `ہاں، میں نے ${dist} کلومیٹر سفر کیا`;
    case 'bn':
      return `হ্যাঁ, ${dist} কিমি গিয়েছি`;
    default:
      return `نعم، قطعت ${dist} كم`;
  }
};

export const getEditBtnText = (lang: Language): string => {
  switch (lang) {
    case 'en':
      return 'Edit Odometer';
    case 'ur':
      return 'اوڈومیٹر تبدیل کریں';
    case 'bn':
      return 'ওডোমিটার সংশোধন করুন';
    default:
      return 'تعديل العداد';
  }
};

/**
 * Detects when a courier ends a short shift (< 30 minutes) after midnight (00:00 - 05:59 Asia/Riyadh),
 * which typically means they forgot to open their shift yesterday and are logging yesterday's orders now.
 */
export function checkLateNightShortShift(startTimeIso?: string): {
  shouldPrompt: boolean;
  yesterdayDate: string;
  durationMinutes: number;
} {
  const nowUtcMs = Date.now();
  const riyadhOffsetMs = 3 * 60 * 60 * 1000;
  const riyadhNow = new Date(nowUtcMs + riyadhOffsetMs);
  const riyadhHour = riyadhNow.getUTCHours();

  const yesterdayRiyadh = new Date(riyadhNow.getTime() - 24 * 60 * 60 * 1000);
  const y = yesterdayRiyadh.getUTCFullYear();
  const m = String(yesterdayRiyadh.getUTCMonth() + 1).padStart(2, '0');
  const d = String(yesterdayRiyadh.getUTCDate()).padStart(2, '0');
  const yesterdayDate = `${y}-${m}-${d}`;

  if (!startTimeIso || riyadhHour >= 6) {
    return { shouldPrompt: false, yesterdayDate, durationMinutes: 999 };
  }

  const startMs = new Date(startTimeIso).getTime();
  if (isNaN(startMs)) {
    return { shouldPrompt: false, yesterdayDate, durationMinutes: 999 };
  }

  const durationMinutes = Math.max(0, Math.round((nowUtcMs - startMs) / 60000));
  return {
    shouldPrompt: durationMinutes < 30,
    yesterdayDate,
    durationMinutes,
  };
}

export const getForgotShiftTitle = (lang: Language): string => {
  switch (lang) {
    case 'en':
      return 'Record Orders for Yesterday?';
    case 'ur':
      return 'کیا کل کے دن آرڈرز درج کریں؟';
    case 'bn':
      return 'গতকালের তারিখে অর্ডার যোগ করবেন?';
    default:
      return 'هل نسيت فتح الوردية أمس؟';
  }
};

export const getForgotShiftMsg = (lang: Language, yesterdayDate: string): string => {
  switch (lang) {
    case 'en':
      return `You opened and closed this shift in less than 30 minutes after midnight. Would you like to record these orders under yesterday (${yesterdayDate})?`;
    case 'ur':
      return `آپ نے آدھی رات کے بعد 30 منٹ سے کم وقت میں شفٹ کھول کر بند کی ہے۔ کیا آپ یہ آرڈرز کل (${yesterdayDate}) کے دن درج کرنا چاہتے ہیں؟`;
    case 'bn':
      return `আপনি মধ্যরাতের পর ৩০ মিনিটেরও কম সময়ে শিফট শুরু করে শেষ করেছেন। আপনি কি এই অর্ডারগুলো গতকালের (${yesterdayDate}) হিসাবে যোগ করতে চান?`;
    default:
      return `يبدو أنك فتحت الوردية وأغلقتها خلال أقل من 30 دقيقة بعد منتصف الليل.\nهل تريد تسجيل هذه الطلبات في يوم أمس (${yesterdayDate})؟`;
  }
};

export const getForgotShiftPrimaryBtn = (lang: Language, yesterdayDate: string): string => {
  switch (lang) {
    case 'en':
      return `Yes, Save for ${yesterdayDate}`;
    case 'ur':
      return `ہاں، ${yesterdayDate} میں درج کریں`;
    case 'bn':
      return `হ্যাঁ, ${yesterdayDate} তারিখে সেভ করুন`;
    default:
      return `نعم، سجلها في يوم ${yesterdayDate}`;
  }
};

export const getForgotShiftSecondaryBtn = (lang: Language): string => {
  switch (lang) {
    case 'en':
      return 'No, Save for Today';
    case 'ur':
      return 'نہیں، آج کے دن درج کریں';
    case 'bn':
      return 'না, আজকের তারিখে সেভ করুন';
    default:
      return 'لا، سجلها في اليوم الحالي';
  }
};
