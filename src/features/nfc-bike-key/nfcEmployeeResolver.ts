import { parsePlateComponents, toEnglishDigits } from '@shared/utils/plateUtils';
import {
  NfcBikeRecord,
  NfcCourierOption,
  NfcDeliveryAppKey,
} from './nfcBikeKeyTypes';

export function normalizeAppKeyFromBackend(raw?: string | null): NfcDeliveryAppKey {
  const v = (raw || '').trim().toLowerCase();
  if (v.includes('keeta') || v.includes('كيتا')) return 'keeta';
  if (v.includes('ninja') || v.includes('نينجا')) return 'ninja';
  if (v.includes('jahez') || v.includes('جاهز')) return 'jahez';
  if (v.includes('toyou') || v.includes('تويو')) return 'toyou';
  return 'hunger';
}

export function extractEmployeeAppAndId(emp: NfcCourierOption): {
  appKey: NfcDeliveryAppKey;
  identifier: string;
} {
  let appKey = normalizeAppKeyFromBackend(emp.application_type);
  let identifier = (emp.application_id || '').trim();

  if (emp.assigned_apps && emp.assigned_apps.trim()) {
    try {
      const parsed = JSON.parse(emp.assigned_apps);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0];
        if (first?.app_type) appKey = normalizeAppKeyFromBackend(first.app_type);
        if (first?.app_id) identifier = String(first.app_id).trim();
      } else if (parsed && typeof parsed === 'object') {
        const entries = Object.entries(parsed).filter(([, v]) => Boolean(String(v || '').trim()));
        if (entries.length > 0) {
          const preferred =
            entries.find(([k]) => normalizeAppKeyFromBackend(k) === appKey) || entries[0];
          appKey = normalizeAppKeyFromBackend(preferred[0]);
          identifier = String(preferred[1]).trim();
        }
      }
    } catch {}
  }

  return { appKey, identifier };
}

export function isPreferredRealEmployee(emp: NfcCourierOption): boolean {
  const nameLower = (emp.name || '').trim().toLowerCase();
  const empNo = toEnglishDigits(String(emp.employee_number || '')).trim();
  const keyNo = toEnglishDigits(String(emp.key_number || '')).trim();
  return (
    String(emp.id).trim() === '2' ||
    empNo === '2' ||
    keyNo === '2' ||
    nameLower.includes('مكرم') ||
    nameLower.includes('makram')
  );
}

export function buildRecordFromRealEmployee(
  uid: string,
  emp: NfcCourierOption,
  existing?: NfcBikeRecord
): NfcBikeRecord {
  const rawPlate = (emp.motorcycle_number || '').trim();
  const parsed = parsePlateComponents(rawPlate);
  const digits = parsed.digits || '';
  const letters = parsed.letters || '';
  const plateText = rawPlate || (digits || letters ? `${letters} ${digits}`.trim() : 'بدون لوحة');
  const { appKey, identifier } = extractEmployeeAppAndId(emp);
  const keyNo = toEnglishDigits(String(emp.key_number || '')).trim();
  const empNo = toEnglishDigits(String(emp.employee_number || '')).trim();
  const bikeNumber = keyNo
    ? `مفتاح #${keyNo}`
    : empNo
      ? `دباب #${empNo}`
      : rawPlate
        ? `دباب ${rawPlate}`
        : `دباب #${String(emp.id).slice(0, 6)}`;

  const sameOwner = existing && existing.defaultDriverId === emp.id;
  return {
    ...(sameOwner ? existing : {}),
    uid,
    bikeNumber,
    employeeNumber: empNo || undefined,
    keyNumber: keyNo || undefined,
    plateText,
    plateDigits: digits,
    plateLetters: letters,
    model: rawPlate ? 'دباب مسجّل' : 'غير محدد',
    defaultDriverId: emp.id,
    defaultDriverName: emp.name,
    defaultAppKey: appKey,
    defaultIdentifier: identifier,
    ...(existing?.lastHandover ? { lastHandover: existing.lastHandover } : {}),
  };
}

export function pickBestRealEmployeeForTag(
  realList: NfcCourierOption[],
  records: Record<string, NfcBikeRecord>,
  currentUid: string
): NfcCourierOption {
  const boundRealIds = new Set(
    Object.entries(records)
      .filter(([k, r]) => k !== currentUid && !String(r.defaultDriverId || '').startsWith('demo-'))
      .map(([, r]) => r.defaultDriverId)
  );
  const unbound = realList.filter((e) => !boundRealIds.has(e.id));
  return (
    unbound.find(isPreferredRealEmployee) ||
    unbound.find((e) => Boolean((e.motorcycle_number || '').trim())) ||
    unbound[0] ||
    realList.find(isPreferredRealEmployee) ||
    realList[0]
  );
}
