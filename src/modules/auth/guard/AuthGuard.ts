import { EmployeeProfile } from '../../../types/delegate';

export const isAuthenticated = (user: EmployeeProfile | null | undefined): boolean => {
  return Boolean(user && user.id);
};
