import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { BackHandler, DeviceEventEmitter } from 'react-native';
import { EmployeeProfile, ThemeColors, Language, TabType } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { AhdaHomeSkeleton } from './custody/components/skeletons/CustodyHome';
import { DashboardSkeleton } from '../../components/skeletons/Dashboard';
import { EshrafPortal } from './SupervisorWorkspace';
import { UserModuleType } from '../../guards/RoleRouter';
import { hasCustodyPermission } from '../../shared/services/custodyApi';
import { hasGroceryPermission } from '../../features/grocery/groceryApi';

const CustodyHomeScreen = React.lazy(() =>
  import('./custody/screens/Home').then((m) => ({
    default: m.AhdaHomeScreen,
  }))
);

const GroceryDashboardScreen = React.lazy(() =>
  import('../../features/grocery/GroceryDashboardScreen').then((m) => ({
    default: m.GroceryDashboardScreen,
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
  const [showGrocery, setShowGrocery] = useState(false);
  const [initialSupervisorTab, setInitialSupervisorTab] = useState<TabType>('home');
  const canOpenCustody = hasCustodyPermission(employee);
  const canOpenGrocery = hasGroceryPermission(employee);

  useEffect(() => {
    if (!canOpenGrocery) return;
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_GROCERY', () => {
      setShowCustody(false);
      setShowGrocery(true);
    });
    return () => sub.remove();
  }, [canOpenGrocery]);

  useEffect(() => {
    if (!showGrocery) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setInitialSupervisorTab('profile');
      setShowGrocery(false);
      return true;
    });
    return () => sub.remove();
  }, [showGrocery]);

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

  if (showGrocery && canOpenGrocery) {
    return (
      <ModuleErrorBoundary
        moduleName="حساب البقالة"
        colors={colors}
        onReset={() => {
          setInitialSupervisorTab('profile');
          setShowGrocery(false);
        }}
      >
        <Suspense fallback={<DashboardSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />}>
          <GroceryDashboardScreen
            employee={employee}
            colors={colors}
            isDarkMode={isDarkMode}
            topInset={topInset}
            onBack={() => {
              setInitialSupervisorTab('profile');
              setShowGrocery(false);
            }}
          />
        </Suspense>
      </ModuleErrorBoundary>
    );
  }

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
