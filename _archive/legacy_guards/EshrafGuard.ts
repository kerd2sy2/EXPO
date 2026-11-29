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
 * Eshraf Guard
 * Validates access to the Supervision (الإشراف) portal.
 */
export const checkEshrafAccess = (user: EmployeeProfile | null | undefined): PortalGuardResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول للوصول لبوابة الإشراف',
      fallbackPortal: 'delegate',
    };
  }

  // Test / reviewer accounts
  if (
    user.national_id === '1234596' ||
    user.employee_number === 'EMP-1234596' ||
    user.phone === '0500000000' ||
    user.phone === '500000000'
  ) {
    return { allowed: true };
  }

  const role = getNormalizedRole(user);

  // Administrative & supervisory roles
  if (
    role === 'SUPERVISOR' ||
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    role === 'SUPERADMIN' ||
    role === 'OWNER' ||
    role === 'GENERAL_MANAGER' ||
    role === 'BRANCH_MANAGER' ||
    user.is_admin ||
    user.is_super_admin
  ) {
    return { allowed: true };
  }

  // Check explicit app permissions
  if (user.app_permissions) {
    if (
      user.app_permissions.eshraf === true ||
      user.app_permissions['apps.eshraf'] === true ||
      user.app_permissions.supervisor === true
    ) {
      return { allowed: true };
    }
  }

  // Check permissions array
  const perms = extractPermissions(user);
  const supervisorPermissions = [
    '*',
    'apps.eshraf',
    'supervisor',
    'supervisor.view',
    'supervisor.manage',
    'delegates.manage',
    'shifts.review',
    'admin',
  ];

  for (const perm of supervisorPermissions) {
    if (perms.includes(perm)) {
      return { allowed: true };
    }
  }

  return {
    allowed: false,
    reason: 'ليس لديك صلاحية للوصول إلى لوحة الإشراف الميداني',
    fallbackPortal: 'delegate',
  };
};

export const hasEshrafPermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkEshrafAccess(user).allowed;
};
