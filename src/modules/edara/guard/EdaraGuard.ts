import { EmployeeProfile } from '../../../types/delegate';
import { GuardAccessResult, isDeveloperUser } from '../../mandob/guard/MandobGuard';

/**
 * Strict Edara Guard
 * Grants access to executive admins, upper management, and server-verified SUPER_ADMIN accounts.
 */
export const checkEdaraAccess = (user: EmployeeProfile | null | undefined): GuardAccessResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول أولاً للوصول إلى بوابة الإدارة',
    };
  }

  // Server-verified SUPER_ADMIN account has full access
  if (isDeveloperUser(user)) {
    return { allowed: true };
  }

  const rawRole = String(
    user.role ||
    user.job_role ||
    (user as any).role_name ||
    ''
  ).toUpperCase().trim();

  const EDARA_ROLES = new Set([
    'SUPER_ADMIN',
    'SUPERADMIN',
    'OWNER',
    'GENERAL_MANAGER',
    'ADMIN',
    'MANAGEMENT',
    'إدارة',
    'مدير',
    'مدير عام',
    'المدير العام',
  ]);
  const isExecutive = EDARA_ROLES.has(rawRole);

  if (isExecutive) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة',
  };
};

export const hasEdaraPermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkEdaraAccess(user).allowed;
};
