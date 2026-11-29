import { EmployeeProfile } from '../types/delegate';
import { PortalGuardResult } from './types';

/**
 * Delegate Guard
 * Drivers, delegates, and any authenticated user testing driver mode have access.
 */
export const checkDelegateAccess = (user: EmployeeProfile | null | undefined): PortalGuardResult => {
  if (!user) {
    return {
      allowed: false,
      reason: 'يجب تسجيل الدخول أولاً للوصول إلى بوابة المندوب',
    };
  }

  // Any authenticated employee profile can access the delegate view
  return { allowed: true };
};

export const hasDelegatePermission = (user: EmployeeProfile | null | undefined): boolean => {
  return checkDelegateAccess(user).allowed;
};
