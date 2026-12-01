import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCKOUT_STORAGE_KEY = '@aams_login_lockout_v1';
export const MAX_FAILED_LOGIN_ATTEMPTS = 3;
export const LOGIN_LOCKOUT_DURATION_MS = 2 * 60 * 1000; // 2 minutes

interface PhoneLockoutRecord {
  failedCount: number;
  lockedUntil: number;
}

type LockoutMap = Record<string, PhoneLockoutRecord>;

function normalizePhoneKey(phone: string): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  return digits || '__default__';
}

async function readLockoutMap(): Promise<LockoutMap> {
  try {
    const raw = await AsyncStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as LockoutMap) : {};
  } catch {
    return {};
  }
}

async function writeLockoutMap(map: LockoutMap): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Non-blocking storage write
  }
}

export async function getLoginLockoutRemaining(phone: string): Promise<number> {
  const key = normalizePhoneKey(phone);
  const map = await readLockoutMap();
  const rec = map[key];
  if (!rec || !rec.lockedUntil) return 0;

  const remainingMs = rec.lockedUntil - Date.now();
  if (remainingMs <= 0) {
    delete map[key];
    await writeLockoutMap(map);
    return 0;
  }
  return Math.ceil(remainingMs / 1000);
}

export async function recordFailedLoginAttempt(phone: string): Promise<{
  locked: boolean;
  remainingSeconds: number;
  failedCount: number;
}> {
  const key = normalizePhoneKey(phone);
  const map = await readLockoutMap();
  const now = Date.now();
  const existing = map[key];

  if (existing && existing.lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((existing.lockedUntil - now) / 1000),
      failedCount: MAX_FAILED_LOGIN_ATTEMPTS,
    };
  }

  const nextFailed = (existing?.failedCount || 0) + 1;
  if (nextFailed >= MAX_FAILED_LOGIN_ATTEMPTS) {
    const lockedUntil = now + LOGIN_LOCKOUT_DURATION_MS;
    map[key] = { failedCount: 0, lockedUntil };
    await writeLockoutMap(map);
    return {
      locked: true,
      remainingSeconds: Math.ceil(LOGIN_LOCKOUT_DURATION_MS / 1000),
      failedCount: MAX_FAILED_LOGIN_ATTEMPTS,
    };
  }

  map[key] = { failedCount: nextFailed, lockedUntil: 0 };
  await writeLockoutMap(map);
  return {
    locked: false,
    remainingSeconds: 0,
    failedCount: nextFailed,
  };
}

export async function clearLoginLockout(phone: string): Promise<void> {
  const key = normalizePhoneKey(phone);
  const map = await readLockoutMap();
  if (map[key]) {
    delete map[key];
    await writeLockoutMap(map);
  }
}

export function formatLockoutCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
