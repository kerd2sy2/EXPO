import { toEnglishDigits } from '@shared/utils/plateUtils';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';
import { VehicleItem } from '../../../../services/shift/operations';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { IdentifierPerformance } from '../../../../types/target';

export type DeliveryPlatformKey = 'keeta' | 'ninja' | 'hungerstation';
export type AssignedAppsMap = Partial<Record<DeliveryPlatformKey, string>>;

/** Parses employee.assigned_apps JSON (and merges legacy application_type/application_id). */
export function parseAssignedAppsMap(
  assignedAppsRaw?: string | null,
  legacyAppType?: string | null,
  legacyAppId?: string | null
): AssignedAppsMap {
  const result: AssignedAppsMap = {};
  if (assignedAppsRaw && typeof assignedAppsRaw === 'string') {
    const trimmed = assignedAppsRaw.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          Object.entries(parsed).forEach(([k, v]) => {
            const pk = normalizePlatformKey(k);
            const val = typeof v === 'string' ? toEnglishDigits(v).trim() : '';
            if (pk !== 'unassigned' && val) {
              result[pk] = val;
            }
          });
        }
      } catch {
        // ignore malformed legacy string
      }
    }
  }
  const legacyKey = normalizePlatformKey(legacyAppType || '');
  const cleanLegacyId = toEnglishDigits((legacyAppId || '').trim());
  if (legacyKey !== 'unassigned' && cleanLegacyId && !result[legacyKey]) {
    result[legacyKey] = cleanLegacyId;
  }
  return result;
}

export const PLATFORM_LOGOS: Record<DeliveryPlatformKey, any> = {
  keeta: require('../../../../../assets/images/platforms/keeta.png'),
  ninja: require('../../../../../assets/images/platforms/ninja.png'),
  hungerstation: require('../../../../../assets/images/platforms/HungerStation.png'),
};

export const PLATFORM_BACKGROUNDS: Record<DeliveryPlatformKey, any> = {
  keeta: require('../../../../../assets/images/platforms/keeta-bg.png'),
  ninja: require('../../../../../assets/images/platforms/ninja-bg.png'),
  hungerstation: require('../../../../../assets/images/platforms/HungbgerStation-.png'),
};

export const DELIVERY_APPS = [
  { key: 'keeta' as DeliveryPlatformKey, label: 'كيتا', fullLabel: 'كيتا (Keeta)', color: '#ea580c', icon: 'bicycle-outline' },
  { key: 'ninja' as DeliveryPlatformKey, label: 'نينجا', fullLabel: 'نينجا (Ninja)', color: '#10b981', icon: 'flash-outline' },
  { key: 'hungerstation' as DeliveryPlatformKey, label: 'هنقرستيشن', fullLabel: 'هنجر (HungerStation)', color: '#f59e0b', icon: 'fast-food-outline' },
] as const;

export const IDENTIFIER_FILTER_PLATFORMS = [
  { key: 'ALL', label: 'الكل' },
  { key: 'keeta', label: 'كيتا (Keeta)' },
  { key: 'ninja', label: 'نينجا (Ninja)' },
  { key: 'hungerstation', label: 'هنجر (HungerStation)' },
] as const;

export function normalizePlatformKey(raw?: string): DeliveryPlatformKey | 'unassigned' {
  const v = (raw || '').trim().toLowerCase();
  if (!v) return 'unassigned';
  if (v.includes('keeta') || v.includes('كيتا') || v.includes('كينتا')) return 'keeta';
  if (v.includes('ninja') || v.includes('نينجا')) return 'ninja';
  if (v.includes('hunger') || v.includes('هنجر') || v.includes('هنقر')) return 'hungerstation';
  return 'unassigned';
}

export function getPlatformLabelAr(key: DeliveryPlatformKey | 'unassigned'): string {
  if (key === 'keeta') return 'كيتا (Keeta)';
  if (key === 'ninja') return 'نينجا (Ninja)';
  if (key === 'hungerstation') return 'هنجر (HungerStation)';
  return 'غير محدد';
}

export function getPlatformColor(key: DeliveryPlatformKey | 'unassigned'): string {
  if (key === 'keeta') return '#ea580c';
  if (key === 'ninja') return '#10b981';
  if (key === 'hungerstation') return '#f59e0b';
  return '#64748b';
}

export function toBackendAppName(key: string): string {
  const norm = normalizePlatformKey(key);
  if (norm === 'keeta') return 'KEETA';
  if (norm === 'ninja') return 'NINJA';
  if (norm === 'hungerstation') return 'HUNGER';
  return '';
}

export interface NormalizedIdentifier {
  id: string;
  code: string;
  driverName: string;
  imageUrl?: string;
  accountStatus?: string;
  appKey: DeliveryPlatformKey;
  appNameAr: string;
  branch?: string;
}

/** Filters fleet vehicles by 3+ plate digits (shows similar plates once 3 digits are typed). */
export function filterVehiclesByQuery(vehicles: VehicleItem[], plateSearchText: string): VehicleItem[] {
  const digits = toEnglishDigits(plateSearchText || '').replace(/\D/g, '');
  if (digits.length < 3) return [];
  return vehicles.filter((v) => toEnglishDigits(v.plate_number || '').replace(/\D/g, '').includes(digits));
}

/** Normalizes, deduplicates, and filters Keeta/Ninja/HungerStation platform identifiers. */
export function normalizeAndFilterIdentifiers(
  allIdentifiers: IdentifierPerformance[],
  modalAppFilter: string,
  identifierSearchText: string,
  employees: DelegateWithStatus[] = []
): NormalizedIdentifier[] {
  const normFilter = modalAppFilter !== 'ALL' ? normalizePlatformKey(modalAppFilter) : null;
  const activeApp = normFilter && normFilter !== 'unassigned' ? normFilter : null;
  const q = toEnglishDigits(identifierSearchText.trim()).toLowerCase();

  const normalized: NormalizedIdentifier[] = [];

  allIdentifiers.forEach((item) => {
    let resolvedKey = normalizePlatformKey(item.app_name);
    if (resolvedKey === 'unassigned') {
      resolvedKey = normalizePlatformKey(`${item.name || ''} ${item.code || ''}`);
    }
    if (resolvedKey === 'unassigned') return;

    const appKey: DeliveryPlatformKey = resolvedKey;
    const appNameAr =
      appKey === 'keeta' ? 'كيتا (Keeta)' : appKey === 'ninja' ? 'نينجا (Ninja)' : 'هنجر (HungerStation)';

    const rawName = (item.name || '').trim();
    const rawCode = (item.code || '').trim();
    const rawDriver = (item.driver_name || '').trim();

    const isNameNumeric = /^\d+$/.test(toEnglishDigits(rawName));
    const isCodeNumeric = /^\d+$/.test(toEnglishDigits(rawCode));

    let code = '';
    let driverName = '';

    if (isCodeNumeric) {
      code = toEnglishDigits(rawCode);
      driverName = (!isNameNumeric && rawName) ? rawName : rawDriver;
    } else if (isNameNumeric) {
      code = toEnglishDigits(rawName);
      driverName = rawDriver || rawCode;
    } else {
      driverName = rawName || rawDriver;
      code = rawCode;
    }

    if (driverName.startsWith('كابتن ') && /^\d+$/.test(driverName.replace('كابتن ', '').trim())) {
      driverName = '';
    }

    normalized.push({
      id: item.id,
      code,
      driverName,
      imageUrl: item.image_url,
      accountStatus: item.account_status,
      appKey,
      appNameAr,
      branch: item.branch,
    });
  });

  // Only include employee-linked IDs for HungerStation (Ninja & Keeta come directly from identifiers with photos)
  employees.forEach((emp) => {
    const appId = toEnglishDigits((emp.application_id || '').trim());
    const empApp = normalizePlatformKey(emp.application_type);
    if (!appId || empApp !== 'hungerstation') return;
    normalized.push({
      id: `emp_${emp.id}_${appId}`,
      code: appId,
      driverName: emp.name || '',
      appKey: empApp,
      appNameAr: getPlatformLabelAr(empApp),
      branch: emp.branch_name,
    });
  });

  const codedDriversSet = new Set<string>();
  const seenCodes = new Set<string>();
  const deduped: NormalizedIdentifier[] = [];

  normalized.filter((x) => x.code !== '').forEach((it) => {
    const codeKey = `${it.appKey}_${it.code}`;
    if (!seenCodes.has(codeKey)) {
      seenCodes.add(codeKey);
      if (it.driverName) {
        codedDriversSet.add(`${it.appKey}_${it.driverName.toLowerCase()}`);
      }
      deduped.push(it);
    }
  });

  normalized.filter((x) => !x.code).forEach((it) => {
    const nameKey = `${it.appKey}_${it.driverName.toLowerCase()}`;
    if (!codedDriversSet.has(nameKey) && !seenCodes.has(nameKey)) {
      seenCodes.add(nameKey);
      deduped.push(it);
    }
  });

  const filtered = deduped.filter((it) => {
    if (activeApp && it.appKey !== activeApp) {
      return false;
    }

    // Hide permanently suspended (suspended=true) accounts unless user is actively searching by name/code
    if (!q && it.accountStatus === 'SUSPENDED_PERM') {
      return false;
    }

    if (q) {
      if (!matchesArabicSearch(identifierSearchText, it.code, it.driverName, it.appNameAr, it.appKey)) {
        return false;
      }
    }

    return true;
  });

  const statusRank = (s?: string) => {
    if (s === 'PRIMARY') return 0;
    if (s === 'ACTIVE') return 1;
    if (s === 'SUSPENDED_PERM') return 3;
    return 2;
  };

  return filtered.sort((a, b) => statusRank(a.accountStatus) - statusRank(b.accountStatus));
}

/** Resolves display name, code, and avatar URL for an identifier ID from the loaded identifiers list. */
export function resolveSelectedIdentifierInfo(
  allIdentifiers: IdentifierPerformance[],
  applicationId: string,
  override?: { name: string; code: string; imageUrl?: string } | null
): { name: string; code: string; imageUrl?: string } | null {
  const cleanId = toEnglishDigits((applicationId || '').trim()).toLowerCase();
  if (!cleanId) return null;
  if (override && toEnglishDigits(override.code).toLowerCase() === cleanId) {
    return override;
  }
  const match = allIdentifiers.find((it) => {
    const code = toEnglishDigits((it.code || '').trim()).toLowerCase();
    const name = (it.name || '').trim().toLowerCase();
    const driver = (it.driver_name || '').trim().toLowerCase();
    return (code && code === cleanId) || (name && name === cleanId) || (driver && driver === cleanId);
  });
  if (!match) return null;
  const displayName =
    match.name && !/^\d+$/.test(match.name.trim()) ? match.name.trim() : match.driver_name || match.name;
  return {
    name: displayName || match.code || applicationId,
    code: match.code || applicationId,
    imageUrl: match.image_url,
  };
}

/** Builds the updateEmployee API payload with synced assigned_apps + legacy primary application fields. */
export function buildEmployeeUpdatePayload(fields: {
  name: string;
  phone: string;
  nationalId: string;
  employeeNumber: string;
  jobRole: string;
  shift: string;
  vehicleType: string;
  motorcycleNumber: string;
  keyNumber: string;
  applicationType: DeliveryPlatformKey;
  assignedAppsMap: AssignedAppsMap;
  iqamaExpirationDate: string;
  licenseExpirationDate: string;
  workStatus: 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE';
  personalImage: string;
  nationalIdImage: string;
  drivingLicenseImage: string;
}): Record<string, any> {
  const primaryAppKey: DeliveryPlatformKey = fields.assignedAppsMap[fields.applicationType]
    ? fields.applicationType
    : (Object.keys(fields.assignedAppsMap)[0] as DeliveryPlatformKey | undefined) || fields.applicationType;
  const primaryAppId = fields.assignedAppsMap[primaryAppKey] || '';

  return {
    name: fields.name.trim(),
    phone: toEnglishDigits(fields.phone.trim()),
    national_id: toEnglishDigits(fields.nationalId.trim()),
    employee_number: toEnglishDigits(fields.employeeNumber.trim()),
    job_role: fields.jobRole,
    shift: fields.shift,
    vehicle_type: fields.vehicleType,
    motorcycle_number: fields.motorcycleNumber.trim(),
    key_number: toEnglishDigits(fields.keyNumber.trim()),
    application_type: primaryAppId ? primaryAppKey : '',
    application_id: toEnglishDigits(primaryAppId),
    assigned_apps: JSON.stringify(fields.assignedAppsMap),
    iqama_expiration_date: fields.iqamaExpirationDate.trim() || undefined,
    license_expiration_date: fields.licenseExpirationDate.trim() || undefined,
    work_status: fields.workStatus,
    personal_image: fields.personalImage.trim() || undefined,
    national_id_image: fields.nationalIdImage.trim() || undefined,
    driving_license_image: fields.drivingLicenseImage.trim() || undefined,
  };
}
