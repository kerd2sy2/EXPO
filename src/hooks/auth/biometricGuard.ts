import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { isBiometricEnabled } from '../../services/api/biometricsStorage';

export const BIOMETRIC_OPT_IN_THRESHOLD = 7;

const APP_USAGE_COUNT_KEY = '@aams_app_usage_count_v1';
const BIOMETRIC_OPT_IN_DISMISSED_KEY = '@aams_biometric_opt_in_dismissed_v1';
const BIOMETRIC_COOLDOWN_MS = 1500;

let inFlightAuthPromise: Promise<LocalAuthentication.LocalAuthenticationResult> | null = null;
let lastAuthFinishedAt = 0;
let usageRecordedThisLaunch = false;

/**
 * Singleton-guarded wrapper around LocalAuthentication.authenticateAsync.
 * Prevents overlapping or repeated biometric prompts caused by rapid taps,
 * component remounts, or AppState resume callbacks firing while the OS dialog closes.
 */
export async function authenticateBiometricOnce(
  options: LocalAuthentication.LocalAuthenticationOptions
): Promise<LocalAuthentication.LocalAuthenticationResult> {
  if (inFlightAuthPromise) {
    return inFlightAuthPromise;
  }

  const now = Date.now();
  if (now - lastAuthFinishedAt < BIOMETRIC_COOLDOWN_MS) {
    return { success: false, error: 'user_cancel' };
  }

  inFlightAuthPromise = (async () => {
    try {
      return await LocalAuthentication.authenticateAsync(options);
    } finally {
      lastAuthFinishedAt = Date.now();
      inFlightAuthPromise = null;
    }
  })();

  return inFlightAuthPromise;
}

/**
 * Translates SDK 58 / Android 15+ LocalAuthentication error codes into clear user-facing messages.
 * Returns null for silent user cancellation so no noisy error dialog appears.
 */
export function getBiometricErrorMessage(error?: string | null, isRTL = true): string | null {
  const code = String(error || '').toLowerCase();
  if (!code || code === 'user_cancel' || code === 'system_cancel' || code === 'app_cancel') {
    return null;
  }
  if (code === 'not_enrolled') {
    return isRTL
      ? 'لا توجد بصمة مسجلة على هذا الجهاز. قم بإضافة بصمة من إعدادات الهاتف أولاً.'
      : 'No biometrics enrolled on this device. Please add one in device settings first.';
  }
  if (code === 'passcode_not_set') {
    return isRTL
      ? 'يرجى تعيين قفل شاشة (رقم سري أو نمط) على الهاتف لتفعيل البصمة.'
      : 'Please set a device screen lock PIN/pattern to use biometrics.';
  }
  if (code === 'lockout' || code === 'lockout_permanent') {
    return isRTL
      ? 'تم إيقاف البصمة مؤقتاً لكثرة المحاولات. استخدم كلمة المرور أو افتح قفل الجهاز.'
      : 'Biometrics temporarily locked due to too many attempts. Use your password instead.';
  }
  return isRTL
    ? 'تعذر التحقق بالبصمة حالياً. يمكنك الدخول بكلمة المرور.'
    : 'Biometric verification failed. You can sign in with your password.';
}

/**
 * Increments the persistent authenticated app usage counter at most once per app launch.
 */
export async function recordAuthenticatedAppUse(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(APP_USAGE_COUNT_KEY);
    const current = Math.max(0, Number.parseInt(raw || '0', 10) || 0);
    if (usageRecordedThisLaunch) {
      return current;
    }
    usageRecordedThisLaunch = true;
    const next = current + 1;
    await AsyncStorage.setItem(APP_USAGE_COUNT_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

/**
 * Resets the per-launch guard on explicit logout so a subsequent fresh login counts as a new use.
 */
export function resetAuthenticatedAppUseSessionFlag(): void {
  usageRecordedThisLaunch = false;
}

/**
 * Marks the 7-uses biometric opt-in modal as handled (accepted or declined) so it never reappears.
 */
export async function markBiometricOptInDismissed(): Promise<void> {
  try {
    await AsyncStorage.setItem(BIOMETRIC_OPT_IN_DISMISSED_KEY, 'true');
  } catch {
    // ignore storage error
  }
}

/**
 * Returns true only when:
 * 1. App has been used at least BIOMETRIC_OPT_IN_THRESHOLD (7) times,
 * 2. User has not already enabled biometrics,
 * 3. User has not already accepted/dismissed the opt-in prompt,
 * 4. Device supports biometrics and has at least one biometric enrolled.
 */
export async function shouldShowBiometricOptInModal(): Promise<boolean> {
  try {
    const [rawCount, dismissed, alreadyEnabled] = await Promise.all([
      AsyncStorage.getItem(APP_USAGE_COUNT_KEY),
      AsyncStorage.getItem(BIOMETRIC_OPT_IN_DISMISSED_KEY),
      isBiometricEnabled(),
    ]);

    if (alreadyEnabled || dismissed === 'true') {
      return false;
    }

    const count = Number.parseInt(rawCount || '0', 10) || 0;
    if (count < BIOMETRIC_OPT_IN_THRESHOLD) {
      return false;
    }

    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);

    return Boolean(hasHardware && isEnrolled);
  } catch {
    return false;
  }
}
