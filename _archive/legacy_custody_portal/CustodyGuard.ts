import { EmployeeProfile } from '../types/delegate';
import { PortalGuardResult } from './types';
import { isDeveloperUser } from '../modules/mandob/guard/MandobGuard';

/**
 * Normalizes user role string
 */
const getNormalizedRole = (user: any): string => {
  return String(user?.role || user?.job_role || user?.role_name || '').toUpperCase().trim();
};

/**
 * Extracts list of permissions from user object
 */
const extractPermissions = (user: any): string[] => {
  if (!user) return [];
  if (Array.isArray(user.permissions)) return user.permissions;
  if (typeof user.permissions === 'string') {
    try {
      const parsed = JSON.parse(user.permissions);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return user.permissions.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
  }
  return [];
};

const CUSTODY_PERMISSIONS = [
  '*',
  'apps.ohda',
  'app.ohda',
  'custody',
  'custody.access',
  'custody.view',
  'custody.add',
  'custody.create',
  'custody.expense',
  'custody.manage',
  'custody.delete',
];

/**
 * Custody Guard (جارد العهدة)
 * Respects explicit `permissions_configured`: when an admin configures permissions for a user
 * (including a supervisor) and revokes custody permissions, access is strictly denied.
 */
export const checkCustodyAccess = (user: EmployeeProfile | null | undefined): PortalGuardResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول للوصول لبوابة العهدة المالية',
      fallbackPortal: 'delegate',
    };
  }

  // Developer account (0500626432) & Super Admins always have full access
  if (isDeveloperUser(user)) {
    return { allowed: true };
  }

  const role = getNormalizedRole(user);

  if (
    role === 'SUPER_ADMIN' ||
    role === 'SUPERADMIN' ||
    role === 'OWNER' ||
    user.is_super_admin
  ) {
    return { allowed: true };
  }

  // Check explicit app permissions
  if (user.app_permissions) {
    if (
      Boolean(user.app_permissions.ohda) ||
      Boolean(user.app_permissions['apps.ohda']) ||
      Boolean(user.app_permissions.custody) ||
      Boolean(user.app_permissions['custody'])
    ) {
      return { allowed: true };
    }
  }

  // Check explicit permissions array
  const perms = extractPermissions(user);
  for (const perm of CUSTODY_PERMISSIONS) {
    if (perms.includes(perm)) {
      return { allowed: true };
    }
  }

  // Only fall back to role-based default if permissions have NOT been explicitly configured
  if (!user.permissions_configured) {
    if (
      role === 'SUPERVISOR' ||
      role === 'CUSTODY' ||
      role === 'ACCOUNTANT' ||
      role === 'ADMIN' ||
      role === 'GENERAL_MANAGER' ||
      role === 'BRANCH_MANAGER' ||
      user.is_admin
    ) {
      return { allowed: true };
    }
  }

  return {
    allowed: false,
    reason: 'ليس لديك صلاحية للوصول إلى إدارة العهدة المالية',
    fallbackPortal: 'delegate',
  };
};

export const hasCustodyPermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkCustodyAccess(user).allowed;
};
