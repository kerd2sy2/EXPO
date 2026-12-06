export interface GuardAccessResult {
  allowed: boolean;
  reason?: string;
}

export const isDeveloperUser = (user: any): boolean => {
  if (!user) return false;
  const rawRole = String(user.role || user.job_role || user.role_name || '').toUpperCase().trim();
  return rawRole === 'SUPER_ADMIN' || rawRole === 'OWNER' || Boolean(user.is_super_admin);
};
