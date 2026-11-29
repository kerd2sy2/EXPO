import { workApi } from '../../../../services/shift/work';

export interface OilStatusSnapshot {
  needs_oil_change?: boolean;
  is_odometer_broken?: boolean;
  remaining_days?: number;
  remaining_distance?: number;
  remaining_oil_km?: number;
  distance_since_oil?: number;
  oil_change_interval?: number;
  interval?: number;
  vehicle_type?: string;
  percentage?: number;
  last_oil_change_date?: string;
}

export const oilSnapshotCache = new Map<string, OilStatusSnapshot>();

export function getOilCacheKey(employeeId?: string, bike?: string): string {
  const cleanBike = (bike || '').trim();
  return employeeId && cleanBike ? `${employeeId}:${cleanBike.toUpperCase()}` : '';
}

export function hasCachedOilStatus(employeeId?: string, bike?: string): boolean {
  const key = getOilCacheKey(employeeId, bike);
  return !key || oilSnapshotCache.has(key);
}

export async function preloadOilStatus(employeeId?: string, bike?: string): Promise<void> {
  const cleanBike = (bike || '').trim();
  const key = getOilCacheKey(employeeId, cleanBike);
  if (!key || !employeeId || oilSnapshotCache.has(key)) return;
  try {
    const res = await workApi.checkOilChange(employeeId, cleanBike);
    if (res) {
      oilSnapshotCache.set(key, res);
      return;
    }
    const fallback = await workApi.getLastKM(employeeId, cleanBike);
    if (fallback) {
      oilSnapshotCache.set(key, fallback);
    }
  } catch {
    // Non-blocking preload
  }
}
