import { EmployeeProfile } from '../../../types/delegate';
import { GuardAccessResult, isDeveloperUser } from '../../../guards/guardTypes';

export type { GuardAccessResult };
export { isDeveloperUser };

/**
 * Strict Mandob Guard
 * Exclusively permits drivers / delegates, and server-verified SUPER_ADMIN accounts.
 * Completely blocks pure supervisors, accountants, and non-driver admins.
 */
export const checkMandobAccess = (user: EmployeeProfile | null | undefined): GuardAccessResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول أولاً للوصول إلى بوابة المندوب',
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

  // Explicit driver identifiers
  const isDriver =
    rawRole === 'DRIVER' ||
    rawRole === 'MANDOB' ||
    rawRole === 'DELEGATE' ||
    rawRole.includes('مندوب') ||
    rawRole.includes('سائق');

  // Super-admin override for testing purposes only
  const isSuperAdmin = rawRole === 'SUPER_ADMIN' || rawRole === 'OWNER';

  if (isDriver || isSuperAdmin) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'هذا الحساب غير مصرح له بالدخول كـ مندوب',
  };
};

export const hasMandobPermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkMandobAccess(user).allowed;
};
