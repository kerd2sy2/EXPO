import { toEnglishDigits } from '@shared/utils/plateUtils';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { IdentifierPerformance } from '../../../../types/target';
import {
  DeliveryPlatformKey,
  normalizePlatformKey,
  parseAssignedAppsMap,
} from '../../modals/edit-employee/helpers';

export type IdentifierStatusFilter =
  | 'ALL_ACTIVE'
  | 'WORKING_NOW'
  | 'AVAILABLE_NOT_WORKING'
  | 'UNLINKED'
  | 'PRIMARY'
  | 'SUSPENDED';

export type IdentifierPlatformFilter = 'ALL' | 'ninja' | 'keeta' | 'hungerstation';

export interface EnrichedIdentifier {
  id: string;
  name: string;
  code: string;
  imageUrl?: string;
  platformKey: DeliveryPlatformKey;
  accountStatus: string;
  isPrimary: boolean;
  isSuspended: boolean;
  linkedEmployee: DelegateWithStatus | null;
  linkedEmployeeName?: string;
  currentAssignedAt?: string;
  isWorkingNow: boolean;
  isAvailableNotWorking: boolean;
  isUnlinked: boolean;
}

export interface IdentifierCounts {
  totalActive: number;
  workingNow: number;
  availableNotWorking: number;
  unlinked: number;
  primary: number;
  suspended: number;
}

/** Joins live identifiers with branch employees (assigned_apps + application_id) and working status. */
export function buildEnrichedIdentifiers(
  identifiers: IdentifierPerformance[],
  employees: DelegateWithStatus[]
): EnrichedIdentifier[] {
  const empByCode = new Map<string, DelegateWithStatus>();

  employees.forEach((emp) => {
    const assigned = parseAssignedAppsMap(
      (emp as any).assigned_apps,
      emp.application_type,
      emp.application_id
    );
    Object.values(assigned).forEach((codeVal) => {
      const clean = toEnglishDigits((codeVal || '').trim()).toLowerCase();
      if (clean && !empByCode.has(clean)) {
        empByCode.set(clean, emp);
      }
    });
    const legacy = toEnglishDigits((emp.application_id || '').trim()).toLowerCase();
    if (legacy && !empByCode.has(legacy)) {
      empByCode.set(legacy, emp);
    }
  });

  const enriched: EnrichedIdentifier[] = [];
  const seen = new Set<string>();

  identifiers.forEach((it) => {
    const plat = normalizePlatformKey(it.app_name);
    if (plat === 'unassigned') return;
    const code = toEnglishDigits((it.code || '').trim());
    const name = (it.name || it.driver_name || code || '').trim();
    const dedupeKey = `${plat}_${code || name.toLowerCase()}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    const accStatus = String(it.account_status || (it.is_active ? 'ACTIVE' : 'SUSPENDED_PERM')).toUpperCase();
    const isPrimary = accStatus === 'PRIMARY';
    const isSuspended = accStatus === 'SUSPENDED_PERM';

    const linkedEmployee =
      (code ? empByCode.get(code.toLowerCase()) : undefined) ||
      (name ? empByCode.get(name.toLowerCase()) : undefined) ||
      null;
    const linkedEmployeeName =
      linkedEmployee?.name || (it.current_employee_name || '').trim() || undefined;

    const isWorkingNow = Boolean(linkedEmployee?.is_working) && !isSuspended;
    const isUnlinked = !linkedEmployeeName && !isSuspended;
    const isAvailableNotWorking = !isSuspended && !isWorkingNow;

    enriched.push({
      id: it.id,
      name: name && !/^\d+$/.test(name) ? name : it.driver_name || code,
      code,
      imageUrl: it.image_url,
      platformKey: plat,
      accountStatus: accStatus,
      isPrimary,
      isSuspended,
      linkedEmployee,
      linkedEmployeeName,
      currentAssignedAt: it.current_assigned_at,
      isWorkingNow,
      isAvailableNotWorking,
      isUnlinked,
    });
  });

  // Sort: Working now -> Primary -> Available -> Suspended
  const rank = (x: EnrichedIdentifier) => {
    if (x.isWorkingNow) return 0;
    if (x.isPrimary) return 1;
    if (!x.isSuspended) return 2;
    return 3;
  };
  return enriched.sort((a, b) => rank(a) - rank(b));
}

export function computeIdentifierCounts(
  items: EnrichedIdentifier[],
  platformFilter: IdentifierPlatformFilter
): IdentifierCounts {
  const scoped =
    platformFilter === 'ALL' ? items : items.filter((i) => i.platformKey === platformFilter);
  return {
    totalActive: scoped.filter((i) => !i.isSuspended).length,
    workingNow: scoped.filter((i) => i.isWorkingNow).length,
    availableNotWorking: scoped.filter((i) => i.isAvailableNotWorking).length,
    unlinked: scoped.filter((i) => i.isUnlinked).length,
    primary: scoped.filter((i) => i.isPrimary && !i.isSuspended).length,
    suspended: scoped.filter((i) => i.isSuspended).length,
  };
}

export function filterEnrichedIdentifiers(
  items: EnrichedIdentifier[],
  platformFilter: IdentifierPlatformFilter,
  statusFilter: IdentifierStatusFilter,
  searchQuery: string
): EnrichedIdentifier[] {
  const hasQuery = searchQuery.trim().length > 0;

  return items.filter((it) => {
    if (platformFilter !== 'ALL' && it.platformKey !== platformFilter) return false;

    if (hasQuery) {
      return matchesArabicSearch(
        searchQuery,
        it.name,
        it.code,
        it.linkedEmployeeName,
        it.linkedEmployee?.key_number
      );
    }

    switch (statusFilter) {
      case 'WORKING_NOW':
        return it.isWorkingNow;
      case 'AVAILABLE_NOT_WORKING':
        return it.isAvailableNotWorking;
      case 'UNLINKED':
        return it.isUnlinked;
      case 'PRIMARY':
        return it.isPrimary && !it.isSuspended;
      case 'SUSPENDED':
        return it.isSuspended;
      case 'ALL_ACTIVE':
      default:
        return !it.isSuspended;
    }
  });
}

const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/** Formats an ISO timestamp in Riyadh-friendly Arabic: "الجمعة 27/11 • 02:45 م" */
export function formatArabicDayHour(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dayName = AR_DAYS[d.getDay()] || '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const h24 = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 || 12;
  return `${dayName} ${dd}/${mm} • ${String(h12).padStart(2, '0')}:${min} ${period}`;
}
