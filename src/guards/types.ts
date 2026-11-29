import { EmployeeProfile, AppPortalType } from '../types/delegate';

export type { AppPortalType };

export interface PortalGuardResult {
  allowed: boolean;
  reason?: string;
  fallbackPortal?: AppPortalType;
}

export interface PortalDefinition {
  id: AppPortalType;
  name: string;
  nameAr: string;
  icon: string;
  badge?: string;
  isAllowed: (user: EmployeeProfile | null | undefined) => boolean;
}
