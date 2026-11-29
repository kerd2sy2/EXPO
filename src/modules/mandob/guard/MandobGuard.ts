import { EmployeeProfile } from '../../../types/delegate';

export interface GuardAccessResult {
  allowed: boolean;
  reason?: string;
}

export const isDeveloperUser = (user: any): boolean => {
  if (!user) return false;
  const p = String(user.phone || user.mobile || user.phone_number || user.username || '').replace(/\D/g, '');
  return p.includes('500626432');
};

/**
 * Strict Mandob Guard
 * Exclusively permits drivers / delegates, and the developer (0500626432).
 * Completely blocks pure supervisors, accountants, and non-driver admins.
 */
export const checkMandobAccess = (user: EmployeeProfile | null | undefined): GuardAccessResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول أولاً للوصول إلى بوابة المندوب',
    };
  }

  // Developer account (0500626432) has full access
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
