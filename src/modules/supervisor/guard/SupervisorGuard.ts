import { EmployeeProfile } from '../../../types/delegate';
import { GuardAccessResult, isDeveloperUser } from '../../mandob/guard/MandobGuard';

/**
 * Strict Supervisor Guard (جارد الإشراف)
 * Permits field supervisors, admins, upper management, and server-verified SUPER_ADMIN accounts.
 * Pure custody keepers / accountants and pure drivers are excluded from Supervision.
 */
export const checkSupervisorAccess = (user: EmployeeProfile | null | undefined): GuardAccessResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول أولاً للوصول إلى بوابة الإشراف',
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

  const isSupervisorOrAdmin =
    rawRole.includes('SUPERVISOR') ||
    rawRole.includes('مشرف') ||
    rawRole.includes('ADMIN') ||
    rawRole.includes('MANAGEMENT') ||
    rawRole.includes('OWNER') ||
    rawRole.includes('GENERAL_MANAGER') ||
    rawRole.includes('BRANCH_MANAGER');

  const hasExplicitAppPerm = Boolean(
    user.app_permissions?.eshraf === true ||
    user.app_permissions?.['apps.eshraf'] === true
  );

  // Check granular supervision permissions
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  const hasSupervisorPerm = perms.some((p: string) => {
    if (typeof p !== 'string') return false;
    const clean = p.toLowerCase().trim();
    return (
      clean === '*' ||
      clean === 'apps.eshraf' ||
      clean === 'app.eshraf' ||
      clean.startsWith('supervisor.') ||
      clean.startsWith('eshraf.')
    );
  });

  if (isSupervisorOrAdmin || hasExplicitAppPerm || hasSupervisorPerm) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'هذا الحساب غير مصرح له بالدخول إلى بوابة الإشراف',
  };
};

export const hasSupervisorPermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkSupervisorAccess(user).allowed;
};
