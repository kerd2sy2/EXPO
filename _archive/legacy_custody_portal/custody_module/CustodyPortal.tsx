import React, { useEffect } from 'react';
import { EmployeeProfile, ThemeColors } from '../../types/delegate';
import { UserModuleType } from '../../guards/RoleRouter';
import { hasCustodyPermission } from '../../guards/CustodyGuard';
import { hasSupervisorPermission } from '../supervisor/guard/SupervisorGuard';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { AhdaHomeScreen } from '../../screens/custody/Home';

export interface CustodyPortalProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onLogout: () => void;
  onToggleTheme: () => void;
  onUpdateEmployee?: (emp: EmployeeProfile) => void;
}

export const CustodyPortal: React.FC<CustodyPortalProps> = ({
  employee,
  colors,
  isDarkMode,
  activeModule,
  onSelectModule,
  onLogout,
  onToggleTheme,
  onUpdateEmployee,
}) => {
  const allowed = hasCustodyPermission(employee);

  useEffect(() => {
    if (!allowed && onSelectModule) {
      onSelectModule(hasSupervisorPermission(employee) ? 'supervisor' : 'mandob');
    }
  }, [allowed, employee, onSelectModule]);

  if (!allowed) return null;

  return (
    <ModuleErrorBoundary moduleName="بوابة العهدة" colors={colors}>
      <AhdaHomeScreen
        currentUser={employee}
        colors={colors}
        isDarkMode={isDarkMode}
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        onLogout={onLogout}
        onToggleTheme={onToggleTheme}
        onUpdateUser={onUpdateEmployee}
      />
    </ModuleErrorBoundary>
  );
};
