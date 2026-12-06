import { apiRequest } from '../api';

export const WORK_CACHE_TTL_MS = 5000;

export interface LastKmResult {
  last_end_km: number;
  last_start_km: number;
  vehicle_brand?: string;
  is_odometer_broken?: boolean;
  registration_image?: string;
  needs_oil_change?: boolean;
  remaining_oil_km?: number;
  distance_since_oil?: number;
  remaining_days?: number;
  oil_status_message?: string;
}

export interface OilChangeCheckResult {
  needs_oil_change: boolean;
  total_distance?: number;
  current_distance?: number;
  distance_since_oil?: number;
  oil_change_interval?: number;
  interval?: number;
  percentage?: number;
  vehicle_type?: string;
  is_odometer_broken?: boolean;
  remaining_days?: number;
  remaining_distance?: number;
  last_oil_change_date?: string;
  oil_status_message?: string;
}

const lastKmCache = new Map<string, { data: LastKmResult | null; time: number }>();
const lastKmInFlight = new Map<string, Promise<LastKmResult | null>>();

export const clearLastKmCache = () => {
  lastKmCache.clear();
};

export const getLastKM = async (
  employeeId: string,
  motorcycleNumber?: string,
  forceRefresh = false
): Promise<LastKmResult | null> => {
  const normalizedBike = (motorcycleNumber || '').trim().toUpperCase();
  const cacheKey = `${employeeId}:${normalizedBike}`;
  if (!forceRefresh) {
    const cachedEntry = lastKmCache.get(cacheKey);
    if (cachedEntry && Date.now() - cachedEntry.time < WORK_CACHE_TTL_MS) return cachedEntry.data;
    const existingPromise = lastKmInFlight.get(cacheKey);
    if (existingPromise) return existingPromise;
  }

  const reqPromise = (async (): Promise<LastKmResult | null> => {
    try {
      const base = motorcycleNumber
        ? `/work/last-km?employee_id=${employeeId}&motorcycle_number=${encodeURIComponent(motorcycleNumber)}`
        : `/work/last-km?employee_id=${employeeId}`;
      const data = await apiRequest<LastKmResult>(forceRefresh ? `${base}&_t=${Date.now()}` : base);
      lastKmCache.set(cacheKey, { data, time: Date.now() });
      return data;
    } catch {
      return null;
    }
  })().finally(() => {
    if (lastKmInFlight.get(cacheKey) === reqPromise) {
      lastKmInFlight.delete(cacheKey);
    }
  });

  lastKmInFlight.set(cacheKey, reqPromise);
  return reqPromise;
};

export const checkOilChange = async (
  employeeId?: string,
  motorcycleNumber?: string
): Promise<OilChangeCheckResult | null> => {
  try {
    const params = new URLSearchParams();
    if (employeeId) params.append('employee_id', employeeId);
    if (motorcycleNumber) params.append('motorcycle_number', motorcycleNumber);
    return await apiRequest<OilChangeCheckResult>(`/work/check-oil?${params.toString()}`);
  } catch {
    return null;
  }
};

export const scanPlate = async (
  imageBase64: string
): Promise<{
  digits: string;
  letters: string;
  full_plate: string;
  arabic_digits?: string;
  arabic_letters?: string;
  english_letters?: string;
  raw_text?: string;
  engine?: string;
  confidence?: number;
} | null> => {
  try {
    return await apiRequest('/work/scan-plate', {
      method: 'POST',
      body: JSON.stringify({ image: imageBase64 }),
      timeoutMs: 14000,
    });
  } catch {
    return null;
  }
};

export const sendPlateFeedback = async (payload: {
  image?: string;
  confirmed_plate: string;
  raw_ocr_text?: string;
  engine_used?: string;
  confidence?: number;
  was_corrected?: boolean;
  employee_id?: string;
}): Promise<void> => {
  try {
    await apiRequest('/work/plate-feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: 8000,
    });
  } catch {}
};
