import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Updates from 'expo-updates';

export interface DebugErrorLog {
  id: string;
  timestamp: string;
  source: 'UNHANDLED_EXCEPTION' | 'REACT_ERROR_BOUNDARY' | 'PROMISE_REJECTION' | 'GPS_TRACKING' | 'API_NETWORK' | 'OTA_UPDATES' | 'MANUAL';
  message: string;
  stack?: string;
  details?: Record<string, any>;
}

const ERROR_LOGS_STORAGE_KEY = '@aams_debug_error_logs_v1';
const MAX_LOGS = 60;

const SENSITIVE_DETAIL_KEYS = new Set([
  'password',
  'passwd',
  'pwd',
  'token',
  'access_token',
  'refresh_token',
  'authorization',
  'secret',
  'otp',
  'national_id',
  'iqama',
  'phone',
  'mobile',
  'iban',
  'bank_account',
  'cookie',
]);

function redactSensitiveText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED_JWT]')
    .replace(/("(?:password|passwd|pwd|token|access_token|refresh_token|authorization|secret|otp)"\s*:\s*)"[^"]*"/gi, '$1"[REDACTED]"')
    .replace(/\b(password|passwd|pwd|token|access_token|refresh_token|secret|otp)\s*[:=]\s*[^\s,&;}"']+/gi, '$1=[REDACTED]')
    .replace(/\b\d{10}\b/g, '[REDACTED_ID]');
}

function sanitizeDetails(value: any, depth = 0): any {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactSensitiveText(value);
  if (typeof value !== 'object') return value;
  if (depth >= 4) return '[TRUNCATED]';
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDetails(item, depth + 1));
  }
  const safe: Record<string, any> = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_DETAIL_KEYS.has(key.toLowerCase())) {
      safe[key] = '[REDACTED]';
    } else {
      safe[key] = sanitizeDetails(val, depth + 1);
    }
  }
  return safe;
}

// In-memory cache for fast access
let inMemoryLogs: DebugErrorLog[] = [];
let isInitialized = false;

/**
 * Initialize the global error interception system
 */
export function initGlobalErrorLogger() {
  if (isInitialized) return;
  isInitialized = true;

  // 1. Load existing persisted logs
  loadLogsFromStorage().catch(() => {});

  // 2. Intercept global unhandled JS errors (React Native ErrorUtils)
  try {
    const g = globalThis as any;
    const globalHandler = g.ErrorUtils?.getGlobalHandler?.();
    g.ErrorUtils?.setGlobalHandler?.((error: any, isFatal?: boolean) => {
      // Fire-and-forget log persistence; never block ErrorUtils global handler on AsyncStorage
      void logDebugError(
        'UNHANDLED_EXCEPTION',
        error?.message || String(error),
        error?.stack,
        { isFatal: Boolean(isFatal) }
      ).catch(() => {});

      // Call original handler synchronously to maintain standard crash behaviors if fatal
      if (globalHandler) {
        globalHandler(error, isFatal);
      }
    });
  } catch (e) {
    if (__DEV__) console.log('[ErrorLogger]: ErrorUtils setup notice:', e);
  }

  // 3. Intercept unhandled promise rejections if available
  try {
    const tracking = require('promise/setimmediate/rejection-tracking');
    if (tracking?.enable) {
      tracking.enable({
        allRejections: true,
        onUnhandled: (id: string, rejection: any) => {
          logDebugError(
            'PROMISE_REJECTION',
            rejection?.message || String(rejection),
            rejection?.stack,
            { promiseId: id }
          ).catch(() => {});
        },
      });
    }
  } catch {}
}

async function loadLogsFromStorage(): Promise<DebugErrorLog[]> {
  try {
    const raw = await AsyncStorage.getItem(ERROR_LOGS_STORAGE_KEY);
    if (raw) {
      inMemoryLogs = JSON.parse(raw);
    }
  } catch {
    inMemoryLogs = [];
  }
  return inMemoryLogs;
}

/**
 * Log an error into the persistent diagnostics store
 */
export async function logDebugError(
  source: DebugErrorLog['source'],
  message: string,
  stack?: string,
  details?: Record<string, any>
): Promise<void> {
  const newLog: DebugErrorLog = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    source,
    message: redactSensitiveText(String(message || 'Unknown Error')),
    stack: __DEV__ && stack ? redactSensitiveText(String(stack)) : undefined,
    details: details ? sanitizeDetails(details) : undefined,
  };

  inMemoryLogs = [newLog, ...inMemoryLogs].slice(0, MAX_LOGS);

  try {
    await AsyncStorage.setItem(ERROR_LOGS_STORAGE_KEY, JSON.stringify(inMemoryLogs));
  } catch (e) {
    // Non-fatal
  }
}

/**
 * Retrieve all recorded error logs
 */
export async function getErrorLogs(): Promise<DebugErrorLog[]> {
  if (inMemoryLogs.length > 0) {
    return inMemoryLogs;
  }
  return await loadLogsFromStorage();
}

/**
 * Clear all recorded error logs
 */
export async function clearErrorLogs(): Promise<void> {
  inMemoryLogs = [];
  try {
    await AsyncStorage.removeItem(ERROR_LOGS_STORAGE_KEY);
  } catch {}
}

/**
 * Collect system and runtime diagnostics
 */
export async function getSystemDiagnostics(): Promise<Record<string, any>> {
  return {
    appVersion: '3.0.0',
    platform: Platform.OS,
    platformVersion: Platform.Version,
    brand: Device.brand || 'Unknown',
    modelName: Device.modelName || 'Unknown',
    deviceYearClass: Device.deviceYearClass || null,
    totalMemoryMB: Device.totalMemory ? Math.round(Device.totalMemory / (1024 * 1024)) : null,
    runtimeVersion: Updates.runtimeVersion || 'appVersion',
    updateId: Updates.updateId || 'embedded',
    channel: Updates.channel || 'default',
    isEmbeddedLaunch: Updates.isEmbeddedLaunch,
    createdAt: new Date().toISOString(),
  };
}
