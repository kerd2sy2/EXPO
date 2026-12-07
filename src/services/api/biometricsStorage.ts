import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureStorage } from '../core/secureStorage';
import { getCachedUser, getStoredRefreshToken } from './tokenAndBranchState';

export interface BiometricUserPreview {
  id: string;
  name: string;
  role: string;
  job_role: string;
  is_admin: boolean;
}

const sanitizeBiometricUser = (user: any): BiometricUserPreview | null => {
  if (!user || typeof user !== 'object') return null;
  const id = user.id != null ? String(user.id) : '';
  if (!id) return null;
  const role = String(user.role || user.job_role || '').trim();
  return {
    id,
    name: String(user.name || '').trim(),
    role,
    job_role: String(user.job_role || role).trim(),
    is_admin: Boolean(user.is_admin),
  };
};

const LAST_SAVED_CREDENTIALS_KEY = 'aams_last_saved_credentials';
const BIOMETRIC_ENABLED_KEY = 'aams_biometric_enabled';
const BIO_BUNDLE_KEY = 'aams_bio_bundle';
const BIO_TOKEN_KEY = 'aams_bio_token';
const BIO_REFRESH_TOKEN_KEY = 'aams_bio_refresh_token';
const BIO_NATIONAL_ID_KEY = 'aams_bio_national_id';
const BIO_USER_KEY = 'aams_bio_user';

interface BiometricBundlePayload {
  token: string;
  refreshToken?: string;
  nationalId: string;
}

export const isBiometricEnabled = async (): Promise<boolean> => {
  try {
    const val = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
    return val === 'true';
  } catch {
    return false;
  }
};

export const setBiometricEnabled = async (enabled: boolean): Promise<void> => {
  try {
    if (enabled) {
      await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
    } else {
      await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'false');
      await clearSavedBiometrics();
    }
  } catch (e) {
    console.log('Error setting biometric status:', e);
  }
};

/**
 * Deletes any previously hardware-auth-bound key metadata before writing into
 * Android Keystore / iOS Keychain so saving or refreshing tokens never pops up
 * extra OS biometric dialogs (biometric gating is handled once by authenticateBiometricOnce).
 */
const safeSetBiometricSecureItem = async (key: string, value: string): Promise<void> => {
  try {
    await secureStorage.removeItem(key).catch(() => {});
    await secureStorage.setItem(key, value);
  } catch {
    await secureStorage.setItem(key, value).catch(() => {});
  }
};

export const saveLastCredentialsForBiometrics = async (
  nationalId: string,
  token: string,
  user: any,
  refreshToken?: string
): Promise<void> => {
  try {
    const resolvedId = String(
      nationalId ||
      user?.national_id ||
      user?.username ||
      user?.phone ||
      user?.email ||
      user?.id ||
      'user'
    ).trim();
    const rToken = refreshToken || getStoredRefreshToken();
    const bundle: BiometricBundlePayload = {
      token,
      ...(rToken ? { refreshToken: rToken } : {}),
      nationalId: resolvedId,
    };

    // Store all sensitive biometric tokens inside a single encrypted Keystore/Keychain entry
    await Promise.all([
      safeSetBiometricSecureItem(BIO_BUNDLE_KEY, JSON.stringify(bundle)),
      secureStorage.removeItem(BIO_TOKEN_KEY).catch(() => {}),
      secureStorage.removeItem(BIO_REFRESH_TOKEN_KEY).catch(() => {}),
      secureStorage.removeItem(BIO_NATIONAL_ID_KEY).catch(() => {}),
    ]);

    const minimalUser = sanitizeBiometricUser(user);
    if (minimalUser) {
      await AsyncStorage.setItem(BIO_USER_KEY, JSON.stringify(minimalUser));
    } else {
      await AsyncStorage.removeItem(BIO_USER_KEY);
    }

    await AsyncStorage.removeItem(LAST_SAVED_CREDENTIALS_KEY);
  } catch (e) {
    console.log('Error saving biometric credentials securely:', e);
  }
};

/**
 * Reads only the saved biometric account's user ID without touching SecureStore tokens,
 * so cross-account checks never trigger an OS biometric prompt.
 */
export const getSavedBiometricUserId = async (): Promise<string | null> => {
  try {
    const rawUser = await AsyncStorage.getItem(BIO_USER_KEY);
    if (!rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return parsed?.id ? String(parsed.id) : null;
  } catch {
    return null;
  }
};

/**
 * Lightweight, zero-prompt check used by LoginScreen on mount to decide
 * whether to display the "Login with Biometrics" button.
 */
export const hasSavedBiometricCredentials = async (): Promise<boolean> => {
  try {
    const enabled = await isBiometricEnabled();
    if (!enabled) return false;
    const rawUser = await AsyncStorage.getItem(BIO_USER_KEY);
    if (rawUser) return true;
    const rawBundle = await secureStorage.getItem(BIO_BUNDLE_KEY).catch(() => null);
    if (rawBundle) return true;
    const [token, nationalId] = await Promise.all([
      secureStorage.getItem(BIO_TOKEN_KEY).catch(() => null),
      secureStorage.getItem(BIO_NATIONAL_ID_KEY).catch(() => null),
    ]);
    return Boolean(token || nationalId);
  } catch {
    return false;
  }
};

export const getSavedCredentialsForBiometrics = async (): Promise<{
  nationalId: string;
  token: string;
  refreshToken?: string;
  user: BiometricUserPreview | null;
} | null> => {
  try {
    const enabled = await isBiometricEnabled();
    if (!enabled) return null;

    let token: string | null = null;
    let nationalId: string | null = null;
    let rToken: string | null = null;

    // 1. Prefer unified single-key encrypted bundle
    const rawBundle = await secureStorage.getItem(BIO_BUNDLE_KEY).catch(() => null);
    if (rawBundle) {
      try {
        const parsed = JSON.parse(rawBundle) as Partial<BiometricBundlePayload>;
        if (parsed?.token) {
          token = String(parsed.token);
          nationalId = parsed.nationalId ? String(parsed.nationalId) : null;
          rToken = parsed.refreshToken ? String(parsed.refreshToken) : null;
        }
      } catch {}
    }

    // 2. Seamless backward-compatible migration from legacy split keys
    if (!token) {
      const [legacyToken, legacyId, legacyRefresh] = await Promise.all([
        secureStorage.getItem(BIO_TOKEN_KEY).catch(() => null),
        secureStorage.getItem(BIO_NATIONAL_ID_KEY).catch(() => null),
        secureStorage.getItem(BIO_REFRESH_TOKEN_KEY).catch(() => null),
      ]);
      token = legacyToken;
      nationalId = legacyId;
      rToken = legacyRefresh;
      if (token) {
        const migratedBundle: BiometricBundlePayload = {
          token,
          ...(rToken ? { refreshToken: rToken } : {}),
          nationalId: nationalId || 'user',
        };
        void safeSetBiometricSecureItem(BIO_BUNDLE_KEY, JSON.stringify(migratedBundle));
      }
    }

    if (token) {
      let user: BiometricUserPreview | null = null;
      try {
        const rawUser = await AsyncStorage.getItem(BIO_USER_KEY);
        user = sanitizeBiometricUser(rawUser ? JSON.parse(rawUser) : await getCachedUser());
      } catch {
        user = sanitizeBiometricUser(await getCachedUser());
      }

      const resolvedId = String(nationalId || user?.id || '').trim();

      if (user || resolvedId) {
        return {
          nationalId: resolvedId || 'user',
          token,
          refreshToken: rToken || undefined,
          user,
        };
      }
    }

    const legacyRaw = await AsyncStorage.getItem(LAST_SAVED_CREDENTIALS_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (parsed?.token && parsed?.nationalId) {
        const minimalUser = sanitizeBiometricUser(parsed.user);
        await saveLastCredentialsForBiometrics(
          parsed.nationalId,
          parsed.token,
          minimalUser,
          parsed.refreshToken
        );
        return {
          nationalId: parsed.nationalId,
          token: parsed.token,
          refreshToken: parsed.refreshToken,
          user: minimalUser,
        };
      }
    }

    return null;
  } catch {
    return null;
  }
};

export const clearSavedBiometrics = async (): Promise<void> => {
  try {
    await Promise.all([
      secureStorage.removeItem(BIO_BUNDLE_KEY),
      secureStorage.removeItem(BIO_TOKEN_KEY),
      secureStorage.removeItem(BIO_REFRESH_TOKEN_KEY),
      secureStorage.removeItem(BIO_NATIONAL_ID_KEY),
      AsyncStorage.removeItem(BIO_USER_KEY),
      AsyncStorage.removeItem(LAST_SAVED_CREDENTIALS_KEY),
    ]);
  } catch {}
};
