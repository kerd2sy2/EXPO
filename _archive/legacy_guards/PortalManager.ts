import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile, AppPortalType } from '../types/delegate';
import { PortalDefinition } from './types';
import { hasDelegatePermission } from './DelegateGuard';
import { hasEshrafPermission } from './EshrafGuard';
import { hasCustodyPermission } from './CustodyGuard';
import { hasEdaraPermission } from './EdaraGuard';

const ACTIVE_PORTAL_STORAGE_KEY = '@aams_active_portal';

export const PORTAL_DEFINITIONS: Record<AppPortalType, PortalDefinition> = {
  delegate: {
    id: 'delegate',
    name: 'Delegate',
    nameAr: 'المندوب',
    icon: 'bicycle-outline',
    isAllowed: (user) => hasDelegatePermission(user),
  },
  eshraf: {
    id: 'eshraf',
    name: 'Supervision',
    nameAr: 'الإشراف',
    icon: 'shield-checkmark-outline',
    isAllowed: (user) => hasEshrafPermission(user),
  },
  custody: {
    id: 'custody',
    name: 'Custody',
    nameAr: 'العهدة',
    icon: 'wallet-outline',
    isAllowed: (user) => hasCustodyPermission(user),
  },
  edara: {
    id: 'edara',
    name: 'Management',
    nameAr: 'الإدارة',
    icon: 'business-outline',
    isAllowed: (user) => hasEdaraPermission(user),
  },
};

/**
 * Returns all portals the user has permission to access
 */
export const getAvailablePortals = (user: EmployeeProfile | null | undefined): AppPortalType[] => {
  if (!user) return ['delegate'];

  const available: AppPortalType[] = [];

  // Order of priority in switcher
  if (hasEdaraPermission(user)) available.push('edara');
  if (hasEshrafPermission(user)) available.push('eshraf');
  if (hasCustodyPermission(user)) available.push('custody');
  if (hasDelegatePermission(user)) available.push('delegate');

  return available.length > 0 ? available : ['delegate'];
};

/**
 * Determines the default landing portal for a user based on their primary role.
 * - Supervisors default to 'eshraf' (and have 'custody' 1-click away).
 * - Managers default to 'edara'.
 * - Drivers default to 'delegate'.
 */
export const getDefaultPortal = (user: EmployeeProfile | null | undefined): AppPortalType => {
  if (!user) return 'delegate';

  const role = String(user.role || user.job_role || '').toUpperCase().trim();

  if (
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    role === 'SUPERADMIN' ||
    role === 'GENERAL_MANAGER' ||
    role === 'BRANCH_MANAGER'
  ) {
    return 'edara';
  }

  if (role === 'SUPERVISOR') {
    return 'eshraf';
  }

  if (role === 'CUSTODY' || role === 'ACCOUNTANT') {
    return 'custody';
  }

  // Fallback to highest available permission
  const available = getAvailablePortals(user);
  return available[0] || 'delegate';
};

/**
 * Checks if user is permitted to open a specific portal
 */
export const canAccessPortal = (
  portal: AppPortalType,
  user: EmployeeProfile | null | undefined
): boolean => {
  const def = PORTAL_DEFINITIONS[portal];
  return def ? def.isAllowed(user) : false;
};

/**
 * Saves user's last selected portal in AsyncStorage
 */
export const saveStoredPortal = async (portal: AppPortalType): Promise<void> => {
  try {
    await AsyncStorage.setItem(ACTIVE_PORTAL_STORAGE_KEY, portal);
  } catch {}
};

/**
 * Retrieves user's last selected portal from AsyncStorage
 */
export const getStoredPortal = async (): Promise<AppPortalType | null> => {
  try {
    const stored = await AsyncStorage.getItem(ACTIVE_PORTAL_STORAGE_KEY);
    if (stored === 'delegate' || stored === 'eshraf' || stored === 'custody' || stored === 'edara') {
      return stored;
    }
  } catch {}
  return null;
};
