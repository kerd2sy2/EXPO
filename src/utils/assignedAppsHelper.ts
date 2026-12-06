import { EmployeeProfile, Language, WorkSession } from '../types/delegate';

export type MultiAppKey = 'keeta' | 'ninja' | 'hunger' | 'toyou';

export interface AssignedAppEntry {
  app_type: MultiAppKey;
  app_id: string;
  temporary?: boolean;
  prev_motorcycle?: string;
}

export interface AppOrderItem {
  app_type: string;
  app_id?: string;
  orders_count: number;
}

export interface PerAppTargetSummary {
  appKey: MultiAppKey;
  appId: string;
  label: string;
  color: string;
  approvedOrders: number;
  pendingOrders: number;
  target: number;
  pct: number;
  remaining: number;
  achieved: boolean;
}

export const MULTI_APP_MONTHLY_TARGET = 460;

export function normalizeAppKey(raw?: string | null): MultiAppKey | null {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return null;
  if (v.includes('keeta') || v.includes('كيتا')) return 'keeta';
  if (v.includes('ninja') || v.includes('نينجا')) return 'ninja';
  if (v.includes('hunger') || v.includes('هنجر') || v.includes('هنقر')) return 'hunger';
  if (v.includes('toyou') || v.includes('تويو')) return 'toyou';
  return null;
}

export function getAppDisplayMeta(appKey: string, lang: Language = 'ar'): {
  label: string;
  color: string;
  icon: string;
} {
  const norm = normalizeAppKey(appKey) || 'keeta';
  if (norm === 'keeta') {
    return {
      label: lang === 'en' ? 'Keeta' : lang === 'ur' ? 'کیٹا' : lang === 'bn' ? 'কিটা' : 'كيتا',
      color: '#00B884',
      icon: 'flash-outline',
    };
  }
  if (norm === 'ninja') {
    return {
      label: lang === 'en' ? 'Ninja' : lang === 'ur' ? 'ننجا' : lang === 'bn' ? 'নিনজা' : 'نينجا',
      color: '#00C2C7',
      icon: 'rocket-outline',
    };
  }
  if (norm === 'hunger') {
    return {
      label:
        lang === 'en'
          ? 'HungerStation'
          : lang === 'ur'
            ? 'ہنگر اسٹیشن'
            : lang === 'bn'
              ? 'হাঙ্গারস্টেশন'
              : 'هنجرستيشن',
      color: '#B45309',
      icon: 'fast-food-outline',
    };
  }
  return {
    label: lang === 'en' ? 'ToYou' : 'تويو',
    color: '#0ea5e9',
    icon: 'cube-outline',
  };
}

/**
 * Parse employee's assigned apps list from `assigned_apps` JSON column,
 * falling back to legacy single `application_type` + `application_id`.
 */
export function parseAssignedApps(
  employee?: Pick<EmployeeProfile, 'assigned_apps' | 'application_type' | 'application_id'> | null
): AssignedAppEntry[] {
  if (!employee) return [];
  const raw = (employee.assigned_apps || '').trim();
  const seen = new Set<MultiAppKey>();
  const result: AssignedAppEntry[] = [];

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const key = normalizeAppKey(item?.app_type || item?.app || item?.platform);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          result.push({
            app_type: key,
            app_id: String(item?.app_id || item?.id || '').trim(),
          });
        }
      } else if (parsed && typeof parsed === 'object') {
        // Support object-map format saved by Supervisor QuickShift / EditEmployee:
        // e.g. { "hungerstation": "12345", "ninja": "67890" }
        for (const [rawKey, rawVal] of Object.entries(parsed)) {
          const key = normalizeAppKey(rawKey);
          const appId =
            typeof rawVal === 'string' || typeof rawVal === 'number'
              ? String(rawVal).trim()
              : String((rawVal as any)?.app_id || (rawVal as any)?.id || '').trim();
          if (!key || !appId || seen.has(key)) continue;
          seen.add(key);
          result.push({
            app_type: key,
            app_id: appId,
          });
        }
      }
    } catch {
      // ignore malformed JSON and fall back to legacy fields
    }
  }

  if (result.length === 0) {
    const legacyKey = normalizeAppKey(employee.application_type);
    if (legacyKey) {
      result.push({
        app_type: legacyKey,
        app_id: String(employee.application_id || '').trim(),
      });
    }
  }

  return result;
}

export function serializeAssignedApps(
  entries: AssignedAppEntry[],
  opts?: { temporary?: boolean; prevMotorcycle?: string }
): string {
  const clean = entries
    .map((e, idx) => ({
      app_type: e.app_type,
      app_id: String(e.app_id || '').trim(),
      ...(opts?.temporary ? { temporary: true } : {}),
      ...(opts?.temporary && idx === 0 && opts?.prevMotorcycle
        ? { prev_motorcycle: opts.prevMotorcycle }
        : {}),
    }))
    .filter((e) => Boolean(e.app_type));
  return clean.length > 0 ? JSON.stringify(clean) : '';
}

/**
 * Parse per-app order breakdown from a WorkSession's `app_orders_json`,
 * falling back to the employee's primary app when legacy single-app sessions are encountered.
 */
export function parseSessionAppOrders(
  session: WorkSession,
  fallbackAppKey?: MultiAppKey | null
): AppOrderItem[] {
  const raw = (session.app_orders_json || '').trim();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const items: AppOrderItem[] = [];
        for (const item of parsed) {
          const key = normalizeAppKey(item?.app_type || item?.app);
          if (!key) continue;
          items.push({
            app_type: key,
            app_id: String(item?.app_id || '').trim() || undefined,
            orders_count: Math.max(0, Number(item?.orders_count) || 0),
          });
        }
        if (items.length > 0) {
          const authTotal = Math.max(0, Number(session.orders_count) || 0);
          if (items.length === 1) {
            items[0].orders_count = authTotal;
          } else {
            const sum = items.reduce((acc, it) => acc + it.orders_count, 0);
            if (sum !== authTotal) {
              let delta = authTotal - sum;
              for (let i = 0; i < items.length && delta !== 0; i++) {
                const updated = items[i].orders_count + delta;
                if (updated < 0) {
                  delta = updated;
                  items[i].orders_count = 0;
                } else {
                  items[i].orders_count = updated;
                  delta = 0;
                }
              }
            }
          }
          return items;
        }
      }
    } catch {
      // fall through
    }
  }

  const total = Math.max(0, Number(session.orders_count) || 0);
  const key =
    normalizeAppKey(session.employee?.application_type) ||
    fallbackAppKey ||
    null;
  if (!key) return [];
  return [{ app_type: key, orders_count: total }];
}
