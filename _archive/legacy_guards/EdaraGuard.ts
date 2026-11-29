import { EmployeeProfile } from '../types/delegate';
import { PortalGuardResult } from './types';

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

/**
 * Edara Guard (جارد الإدارة)
 * Higher management, branch managers, company leadership, and system administrators.
 */
export const checkEdaraAccess = (user: EmployeeProfile | null | undefined): PortalGuardResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول للوصول لبوابة الإدارة',
      fallbackPortal: 'delegate',
    };
  }

  const role = getNormalizedRole(user);

  if (
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    role === 'SUPERADMIN' ||
    role === 'OWNER' ||
    role === 'GENERAL_MANAGER' ||
    role === 'BRANCH_MANAGER' ||
    role === 'EXECUTIVE' ||
    user.is_admin ||
    user.is_super_admin
  ) {
    return { allowed: true };
  }

  if (user.app_permissions) {
    if (
      user.app_permissions.edara === true ||
      user.app_permissions['apps.edara'] === true ||
      user.app_permissions.management === true
    ) {
      return { allowed: true };
    }
  }

  const perms = extractPermissions(user);
  const edaraPermissions = [
    '*',
    'apps.edara',
    'admin',
    'management',
    'reports.all',
    'branch.manage',
  ];

  for (const perm of edaraPermissions) {
    if (perms.includes(perm)) {
      return { allowed: true };
    }
  }

  return {
    allowed: false,
    reason: 'هذه البوابة مخصصة للإدارة وإدارة الفروع فقط',
    fallbackPortal: 'delegate',
  };
};

export const hasEdaraPermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkEdaraAccess(user).allowed;
};
