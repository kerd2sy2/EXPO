import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { BackHandler } from 'react-native';
import { EmployeeProfile, ThemeColors, Language, TabType } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { AhdaHomeSkeleton } from './custody/components/skeletons/CustodyHome';
import { DashboardSkeleton } from '../../components/skeletons/Dashboard';
import { EshrafPortal } from './SupervisorWorkspace';
import { UserModuleType } from '../../guards/RoleRouter';
import { hasCustodyPermission } from '../../shared/services/custodyApi';

const CustodyHomeScreen = React.lazy(() =>
  import('./custody/screens/Home').then((m) => ({
    default: m.AhdaHomeScreen,
  }))
);

export interface SupervisorPortalProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  lang: Language;
  t: any;
  isRTL: boolean;
  topInset: number;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onLogout: (skipConfirm?: boolean) => void;
  onToggleTheme: () => void;
  onUpdateEmployee?: (emp: EmployeeProfile) => void;
}

export const SupervisorPortal: React.FC<SupervisorPortalProps> = ({
  employee,
  colors,
  isDarkMode,
  lang,
  t,
  isRTL,
  topInset,
  activeModule,
  onSelectModule,
  onLogout,
  onToggleTheme,
  onUpdateEmployee,
}) => {
  const [showCustody, setShowCustody] = useState(false);
  const [initialSupervisorTab, setInitialSupervisorTab] = useState<TabType>('home');
  const canOpenCustody = hasCustodyPermission(employee);

  // Pre-warm Custody chunk in background so tapping "العهدة" opens instantaneously
  useEffect(() => {
    if (!canOpenCustody) return;
    const t = setTimeout(() => {
      import('./custody/screens/Home').catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [canOpenCustody]);

  const switchView = useCallback((target: 'custody' | 'supervisor') => {
    setInitialSupervisorTab('home');
    setShowCustody(target === 'custody');
  }, []);

  useEffect(() => {
    if (!showCustody) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      switchView('supervisor');
      return true;
    });
    return () => sub.remove();
  }, [showCustody, switchView]);

  if (showCustody && canOpenCustody) {
    return (
      <ModuleErrorBoundary moduleName="العهدة" colors={colors} onReset={() => switchView('supervisor')}>
        <Suspense fallback={<AhdaHomeSkeleton colors={colors} isDarkMode={isDarkMode} includeHeader topInset={topInset} />}>
          <CustodyHomeScreen
            currentUser={employee}
            colors={colors}
            isDarkMode={isDarkMode}
            activeModule={activeModule}
            onSelectModule={(mod) => {
              if (mod === 'supervisor') {
                switchView('supervisor');
              } else {
                setShowCustody(false);
                onSelectModule?.(mod);
              }
            }}
            onLogout={() => onLogout(true)}
            onToggleTheme={onToggleTheme}
            onUpdateUser={onUpdateEmployee}
            onOpenProfile={() => {
              setInitialSupervisorTab('profile');
              setShowCustody(false);
            }}
          />
        </Suspense>
      </ModuleErrorBoundary>
    );
  }

  return (
    <ModuleErrorBoundary moduleName="بوابة الإشراف" colors={colors}>
      <EshrafPortal
        employee={employee}
        colors={colors}
        isDarkMode={isDarkMode}
        lang={lang}
        t={t}
        isRTL={isRTL}
        initialTab={initialSupervisorTab}
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        onLogout={() => onLogout(false)}
        onToggleTheme={onToggleTheme}
        onSwitchPortal={(p) => {
          if (p === 'custody') {
            if (canOpenCustody) switchView('custody');
            return;
          }
          if (!onSelectModule) return;
          if (p === 'delegate') onSelectModule('mandob');
          else if (p === 'eshraf') onSelectModule('supervisor');
          else onSelectModule(p);
        }}
        onUpdateEmployee={onUpdateEmployee}
      />
    </ModuleErrorBoundary>
  );
};
