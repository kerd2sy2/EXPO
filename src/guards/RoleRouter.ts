import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile } from '../types/delegate';
import { hasMandobPermission } from '../modules/mandob/guard/MandobGuard';
import { hasSupervisorPermission } from '../modules/supervisor/guard/SupervisorGuard';
import { hasEdaraPermission } from '../modules/edara/guard/EdaraGuard';

export type UserModuleType = 'mandob' | 'supervisor' | 'edara';

const STORED_PORTAL_KEY = '@aams_active_module';

export interface UserRoleResolution {
  activeModule: UserModuleType | null;
  availableModules: UserModuleType[];
  isMultiRole: boolean;
  canAccessMandob: boolean;
  canAccessSupervisor: boolean;
  canAccessEdara: boolean;
}

/**
 * Resolves available modules strictly across the 3 core portals (mandob, supervisor, edara).
 * Custody is a permission-gated feature inside the supervisor portal, not a standalone portal.
 * Returns activeModule: null when the user has no authorized portal (never defaults to mandob).
 */
export const resolveUserRoles = (user: EmployeeProfile | null | undefined): UserRoleResolution => {
  const canAccessMandob = hasMandobPermission(user);
  const canAccessSupervisor = hasSupervisorPermission(user);
  const canAccessEdara = hasEdaraPermission(user);

  const availableModules: UserModuleType[] = [];
  if (canAccessMandob) availableModules.push('mandob');
  if (canAccessSupervisor) availableModules.push('supervisor');
  if (canAccessEdara) availableModules.push('edara');

  let defaultModule: UserModuleType | null = null;
  if (canAccessMandob && !canAccessSupervisor && !canAccessEdara) {
    defaultModule = 'mandob';
  } else if (canAccessSupervisor && !canAccessMandob) {
    defaultModule = 'supervisor';
  } else if (canAccessEdara && !canAccessMandob && !canAccessSupervisor) {
    defaultModule = 'edara';
  } else if (availableModules.length > 0) {
    defaultModule = availableModules[0];
  }

  return {
    activeModule: defaultModule,
    availableModules,
    isMultiRole: availableModules.length > 1,
    canAccessMandob,
    canAccessSupervisor,
    canAccessEdara,
  };
};

export const getStoredModule = async (): Promise<UserModuleType | null> => {
  try {
    const val = await AsyncStorage.getItem(STORED_PORTAL_KEY);
    if (val === 'mandob' || val === 'supervisor' || val === 'edara') {
      return val;
    }
    // Gracefully migrate legacy stored 'custody' value to 'supervisor'
    if (val === 'custody') {
      return 'supervisor';
    }
    return null;
  } catch {
    return null;
  }
};

export const saveStoredModule = async (module: UserModuleType): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORED_PORTAL_KEY, module);
  } catch {
    // Non-blocking
  }
};
