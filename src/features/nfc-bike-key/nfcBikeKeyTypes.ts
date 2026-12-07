import { Language, ThemeColors } from '../../types/delegate';

export type NfcDeliveryAppKey = 'hunger' | 'keeta' | 'ninja' | 'jahez' | 'toyou';

export interface NfcDeliveryAppOption {
  key: NfcDeliveryAppKey;
  labelAr: string;
  labelEn: string;
  color: string;
  samplePrefix: string;
}

export interface NfcCourierOption {
  id: string;
  name: string;
  employee_number?: string;
  key_number?: string;
  motorcycle_number?: string;
  application_type?: string;
  application_id?: string;
  assigned_apps?: string;
}

export interface NfcCourierSnapshot {
  employeeId: string;
  prevMotorcycle?: string;
  prevAppType?: string;
  prevAppId?: string;
  prevAssignedApps?: string;
}

export interface NfcHandoverLogEntry {
  id: string;
  handedOverAt: string;
  handedOverRiyadhTime: string;
  supervisorId: string;
  supervisorName: string;
  bikeNumber: string;
  plateText: string;
  tagUid: string;
  originalDriverId: string;
  originalDriverName: string;
  assignedDriverId: string;
  assignedDriverName: string;
  appKey: NfcDeliveryAppKey;
  identifier: string;
  isTemporaryChange: boolean;
  status: 'handed_over' | 'returned';
  returnedAt?: string;
  returnedRiyadhTime?: string;
}

export interface NfcBikeRecord {
  uid: string;
  bikeNumber: string;
  employeeNumber?: string;
  keyNumber?: string;
  plateText: string;
  plateDigits: string;
  plateLetters: string;
  model: string;
  defaultDriverId: string;
  defaultDriverName: string;
  defaultAppKey: NfcDeliveryAppKey;
  defaultIdentifier: string;
  tempDriverId?: string;
  tempDriverName?: string;
  tempAppKey?: NfcDeliveryAppKey;
  tempIdentifier?: string;
  /** Riyadh calendar date YYYY-MM-DD when the temporary assignment is valid */
  tempAssignedDate?: string;
  /** Original courier values captured before a temporary change for auto-revert */
  tempSnapshot?: NfcCourierSnapshot;
  /** Most recent key handover record for this bike */
  lastHandover?: NfcHandoverLogEntry;
}

export type NfcBikeKeyModalMode = 'inspect' | 'start-shift-verify';

export interface NfcBikeKeyModalProps {
  visible: boolean;
  onClose: () => void;
  mode?: NfcBikeKeyModalMode;
  /** When passed from auto-NFC detection, jumps immediately to the bike plate & settings step. */
  initialTagUid?: string | null;
  onConfirmStartShift?: (bike: NfcBikeRecord) => void;
  onSaved?: (bike: NfcBikeRecord, syncedToBackend: boolean) => void;
  employees?: NfcCourierOption[];
  currentEmployee?: NfcCourierOption | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
}

export const NFC_DELIVERY_APPS: NfcDeliveryAppOption[] = [
  { key: 'hunger', labelAr: 'هنقرستيشن', labelEn: 'HungerStation', color: '#D97706', samplePrefix: 'HS' },
  { key: 'keeta', labelAr: 'كيتا', labelEn: 'Keeta', color: '#00B884', samplePrefix: 'KT' },
  { key: 'ninja', labelAr: 'نينجا', labelEn: 'Ninja', color: '#00C2C7', samplePrefix: 'NJ' },
  { key: 'jahez', labelAr: 'جاهز', labelEn: 'Jahez', color: '#EF4444', samplePrefix: 'JH' },
  { key: 'toyou', labelAr: 'تويو', labelEn: 'ToYou', color: '#0EA5E9', samplePrefix: 'TY' },
];

export const DEFAULT_DEMO_COURIERS: NfcCourierOption[] = [
  { id: 'demo-drv-1', name: 'أحمد محمد العتيبي' },
  { id: 'demo-drv-2', name: 'خالد سعيد القحطاني' },
  { id: 'demo-drv-3', name: 'محمود حسن السعيد' },
  { id: 'demo-drv-4', name: 'يوسف عبد الله الحربي' },
  { id: 'demo-drv-5', name: 'عمر طارق الدوسري' },
];

export const DEFAULT_DEMO_BIKES: Omit<NfcBikeRecord, 'uid'>[] = [
  {
    bikeNumber: 'دباب #104',
    plateText: 'أ ب ج 4821',
    plateDigits: '4821',
    plateLetters: 'أ ب ج',
    model: 'Honda CB150F',
    defaultDriverId: 'demo-drv-1',
    defaultDriverName: 'أحمد محمد العتيبي',
    defaultAppKey: 'hunger',
    defaultIdentifier: 'HS-4821',
  },
  {
    bikeNumber: 'دباب #208',
    plateText: 'د هـ و 9152',
    plateDigits: '9152',
    plateLetters: 'د ه و',
    model: 'Suzuki Gixxer 155',
    defaultDriverId: 'demo-drv-2',
    defaultDriverName: 'خالد سعيد القحطاني',
    defaultAppKey: 'keeta',
    defaultIdentifier: 'KT-9152',
  },
  {
    bikeNumber: 'دباب #315',
    plateText: 'ح ط ي 6340',
    plateDigits: '6340',
    plateLetters: 'ح ط ي',
    model: 'Bajaj Pulsar 150',
    defaultDriverId: 'demo-drv-3',
    defaultDriverName: 'محمود حسن السعيد',
    defaultAppKey: 'ninja',
    defaultIdentifier: 'NJ-6340',
  },
  {
    bikeNumber: 'دباب #412',
    plateText: 'ك ل م 7289',
    plateDigits: '7289',
    plateLetters: 'ك ل م',
    model: 'Honda CB125F',
    defaultDriverId: 'demo-drv-4',
    defaultDriverName: 'يوسف عبد الله الحربي',
    defaultAppKey: 'jahez',
    defaultIdentifier: 'JH-7289',
  },
];
