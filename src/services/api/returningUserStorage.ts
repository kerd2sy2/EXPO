import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatImageUrl } from './tokenAndBranchState';

const RETURNING_USER_KEY = '@aams_returning_user_preview_v1';

export interface ReturningUserPreview {
  identifier: string;
  displayName: string;
  localizedNames?: string;
  avatarUrl?: string;
  role?: string;
  isVerified?: boolean;
}

/**
 * Extracts and stores a lightweight, non-sensitive returning-user preview
 * (name, avatar URL, identifier, role, verification status) in AsyncStorage.
 * Preserved across explicit logout; cleared only when the user taps "Switch Account".
 */
export const saveReturningUserPreview = async (
  emp: any,
  fallbackIdentifier?: string
): Promise<void> => {
  try {
    if (!emp) return;
    const identifier = String(
      fallbackIdentifier ||
        emp.phone ||
        emp.national_id ||
        emp.username ||
        emp.email ||
        ''
    ).trim();
    const displayName = String(emp.name || emp.full_name || emp.username || '').trim();
    if (!identifier || !displayName) return;

    const rawAvatar = emp.personal_image || emp.avatar_url || emp.avatar || '';
    const avatarUrl = rawAvatar ? formatImageUrl(rawAvatar) || String(rawAvatar) : undefined;

    const payload: ReturningUserPreview = {
      identifier,
      displayName,
      localizedNames: typeof emp.localized_names === 'string' ? emp.localized_names : undefined,
      avatarUrl,
      role: String(emp.job_role || emp.role || '').trim() || undefined,
      isVerified: Boolean(emp.is_verified),
    };
    await AsyncStorage.setItem(RETURNING_USER_KEY, JSON.stringify(payload));
  } catch {
    // non-critical UX cache
  }
};

export const getReturningUserPreview = async (): Promise<ReturningUserPreview | null> => {
  try {
    const raw = await AsyncStorage.getItem(RETURNING_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ReturningUserPreview;
    if (!parsed?.identifier || !parsed?.displayName) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const clearReturningUserPreview = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(RETURNING_USER_KEY);
  } catch {
    // ignore
  }
};
