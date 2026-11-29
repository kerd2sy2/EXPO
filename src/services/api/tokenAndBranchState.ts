import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureStorage } from '../core/secureStorage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://api.kerd2sy.com/api/v1';

export const formatImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('file:')
  ) {
    return trimmed;
  }
  const cleanUrl = trimmed.replace(/^\/+/, '');
  const baseDomain = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

  if (cleanUrl.includes('operation-videos/') || cleanUrl.includes('operation_videos/')) {
    const uuidMatch = cleanUrl.match(/[0-9a-fA-F-]{36}/);
    if (uuidMatch) {
      return `${baseDomain}/api/v1/operation-videos/${uuidMatch[0]}/stream`;
    }
    if (cleanUrl.startsWith('api/')) {
      return `${baseDomain}/${cleanUrl}`;
    }
  }

  if (cleanUrl.startsWith('api/v1/uploads/')) {
    return `${baseDomain}/${cleanUrl}`;
  }
  if (cleanUrl.startsWith('api/') || cleanUrl.startsWith('uploads/')) {
    return `${baseDomain}/${cleanUrl}`;
  }
  return `${baseDomain}/uploads/${cleanUrl}`;
};

const TOKEN_KEY = 'aams_delegate_token';
const REFRESH_TOKEN_KEY = 'aams_delegate_refresh_token';
const USER_KEY = 'aams_delegate_user';
const ACTIVE_BRANCH_ID_KEY = 'aams_active_branch_id';
const ACTIVE_BRANCH_NAME_KEY = 'aams_active_branch_name';
export const APP_LANGUAGE_KEY = '@aams_app_language';

let storedToken: string | null = null;
let storedRefreshToken: string | null = null;
let currentBranchId: string | null = null;
let activeBranchId: string | null = null;
let activeBranchName: string | null = null;

export interface BranchItem {
  id: string;
  name: string;
  code?: string;
  is_active?: boolean;
}

export const setCurrentBranchId = (branchId: string | null) => {
  currentBranchId = branchId ? String(branchId).trim() : null;
};

export const getCurrentBranchId = () => currentBranchId;
export const getActiveBranchId = (): string | null => activeBranchId || currentBranchId;
export const getActiveBranchName = (): string | null => activeBranchName;

export const loadActiveBranch = async (): Promise<{ id: string | null; name: string | null }> => {
  try {
    const [id, name] = await Promise.all([
      AsyncStorage.getItem(ACTIVE_BRANCH_ID_KEY),
      AsyncStorage.getItem(ACTIVE_BRANCH_NAME_KEY),
    ]);
    if (id) {
      activeBranchId = id;
      currentBranchId = id;
    }
    if (name) activeBranchName = name;
    return { id: activeBranchId, name: activeBranchName };
  } catch (e) {
    console.log('Error reading active branch from storage:', e);
  }
  return { id: null, name: null };
};

export const setActiveBranch = async (
  id: string | null,
  name?: string | null
): Promise<void> => {
  activeBranchId = id;
  currentBranchId = id;
  if (name !== undefined) {
    activeBranchName = name;
  }
  try {
    if (id) {
      const tasks = [AsyncStorage.setItem(ACTIVE_BRANCH_ID_KEY, id)];
      if (name) {
        tasks.push(AsyncStorage.setItem(ACTIVE_BRANCH_NAME_KEY, name));
      }
      await Promise.all(tasks);
    } else {
      activeBranchName = null;
      await Promise.all([
        AsyncStorage.removeItem(ACTIVE_BRANCH_ID_KEY),
        AsyncStorage.removeItem(ACTIVE_BRANCH_NAME_KEY),
      ]);
    }
  } catch (e) {
    console.log('Error saving active branch to storage:', e);
  }
};

function hasGlobalBranchRole(user: any): boolean {
  if (!user) return false;
  const role = String(user.role || user.job_role || '').toUpperCase();
  if (role === 'SUPER_ADMIN' || role === 'OWNER' || role === 'GENERAL_MANAGER') {
    return true;
  }
  const perms: string[] = Array.isArray(user.permissions) ? user.permissions : [];
  return (
    perms.includes('*') ||
    perms.includes('all_branches') ||
    perms.includes('branches.manage') ||
    perms.includes('branches:all') ||
    perms.includes('view_all_branches')
  );
}

export const resolveEffectiveBranchId = (user: any): string | null => {
  if (!user) return null;
  const assigned = user.branch_id || user.branch?.id;
  if (hasGlobalBranchRole(user)) {
    const preferred = activeBranchId || user.selected_branch_id || assigned;
    return preferred ? String(preferred).trim() : null;
  }
  return assigned ? String(assigned).trim() : null;
};

export const loadStoredToken = async (): Promise<string | null> => {
  try {
    const [token, rToken] = await Promise.all([
      secureStorage.getItem(TOKEN_KEY),
      secureStorage.getItem(REFRESH_TOKEN_KEY),
    ]);
    if (token) storedToken = token;
    if (rToken) storedRefreshToken = rToken;
    return storedToken;
  } catch (e) {
    console.log('Error reading token from storage:', e);
  }
  return null;
};

export const loadStoredRefreshToken = async (): Promise<string | null> => {
  try {
    const rToken = await secureStorage.getItem(REFRESH_TOKEN_KEY);
    if (rToken) {
      storedRefreshToken = rToken;
      return rToken;
    }
  } catch (e) {
    console.log('Error reading refresh token from storage:', e);
  }
  return null;
};

export const setAuthToken = async (
  token: string | null,
  refreshToken?: string | null
): Promise<void> => {
  storedToken = token;
  if (refreshToken !== undefined) {
    storedRefreshToken = refreshToken;
  }
  try {
    if (token) {
      await secureStorage.setItem(TOKEN_KEY, token);
      if (refreshToken) {
        await secureStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
    } else {
      storedRefreshToken = null;
      currentBranchId = null;
      activeBranchId = null;
      activeBranchName = null;
      await Promise.all([
        secureStorage.removeItem(TOKEN_KEY),
        secureStorage.removeItem(REFRESH_TOKEN_KEY),
        AsyncStorage.removeItem(USER_KEY),
        AsyncStorage.removeItem(ACTIVE_BRANCH_ID_KEY),
        AsyncStorage.removeItem(ACTIVE_BRANCH_NAME_KEY),
      ]);
    }
  } catch (e) {
    console.log('Error saving token to secure storage:', e);
  }
};

export const getStoredToken = (): string | null => storedToken;
export const getStoredRefreshToken = (): string | null => storedRefreshToken;

type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export const onSessionExpired = (listener: SessionExpiredListener) => {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
};

let lastExpiredTrigger = 0;
export const triggerSessionExpired = () => {
  const now = Date.now();
  if (now - lastExpiredTrigger < 4000) return;
  lastExpiredTrigger = now;
  sessionExpiredListeners.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.error('Error in sessionExpired listener:', e);
    }
  });
};

type PermissionDeniedListener = () => void;
const permissionDeniedListeners = new Set<PermissionDeniedListener>();

export const onPermissionDenied = (listener: PermissionDeniedListener) => {
  permissionDeniedListeners.add(listener);
  return () => {
    permissionDeniedListeners.delete(listener);
  };
};

export const triggerPermissionDenied = () => {
  permissionDeniedListeners.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.error('Error in permissionDenied listener:', e);
    }
  });
};

type ProfileRefreshListener = () => void;
const profileRefreshListeners = new Set<ProfileRefreshListener>();

export const onProfileRefreshNeeded = (listener: ProfileRefreshListener) => {
  profileRefreshListeners.add(listener);
  return () => {
    profileRefreshListeners.delete(listener);
  };
};

export const triggerProfileRefresh = () => {
  profileRefreshListeners.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.error('Error in profileRefresh listener:', e);
    }
  });
};

export const saveCachedUser = async (user: any): Promise<void> => {
  try {
    if (user) {
      const effectiveBranch = resolveEffectiveBranchId(user);
      currentBranchId = effectiveBranch;
      const normalizedUser =
        !hasGlobalBranchRole(user) && effectiveBranch
          ? { ...user, branch_id: effectiveBranch, selected_branch_id: effectiveBranch }
          : user;
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
    } else {
      currentBranchId = null;
      await AsyncStorage.removeItem(USER_KEY);
    }
  } catch (e) {
    console.log('Error saving user to AsyncStorage:', e);
  }
};

export const getCachedUser = async (): Promise<any | null> => {
  try {
    const json = await AsyncStorage.getItem(USER_KEY);
    if (!json) return null;
    const parsed = JSON.parse(json);
    const effectiveBranch = resolveEffectiveBranchId(parsed);
    if (effectiveBranch && !currentBranchId) {
      currentBranchId = effectiveBranch;
    }
    return parsed;
  } catch {
    return null;
  }
};
