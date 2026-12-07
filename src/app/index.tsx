import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { View, StyleSheet, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Language, ThemeColors, EmployeeProfile } from '../types/delegate';
import { translations } from '../constants/translations';
import { getDelegateThemeColors } from '../constants/delegateTheme';
import { saveCachedUser, saveStoredLanguage } from '../services/api';
import { initGlobalErrorLogger } from '../services/core/errorLogger';
import { trackAppOpenAndMaybePromptReview } from '../services/core/storeReviewService';
import { notificationService } from '../services/notifications/notifications';

import {
  resolveUserRoles,
  getStoredModule,
  saveStoredModule,
  UserModuleType,
} from '../guards/RoleRouter';

import { LoginScreen } from '../screens/login/Login';
import { ModuleErrorBoundary } from '../components/error-boundaries/ModuleErrorBoundary';
import { HomeScreenSkeleton } from '../components/skeletons/Home';
import { DashboardSkeleton } from '../components/skeletons/Dashboard';
import { ActionAlertBottomSheet, AlertModalConfig } from '../components/modals/common/ActionAlert';
import { AppUpdateBottomSheet } from '../components/modals/common/AppUpdate';
import { BiometricOptInModal } from '../components/modals/auth/BiometricOptInModal';
import { useAuthSession } from '../features/auth-session/useAuthSession';
import { useAppUpdates } from '../hooks/app/useAppUpdates';
import {
  recordAuthenticatedAppUse,
  shouldShowBiometricOptInModal,
} from '../hooks/auth/biometricGuard';

// Lazy-loaded role-isolated portals: each role ONLY loads its own module on demand
const MandobPortal = React.lazy(() =>
  import('../modules/mandob/MandobPortal').then((m) => ({
    default: m.MandobPortal || (m as unknown as { default: typeof m.MandobPortal }).default,
  }))
);
const SupervisorPortal = React.lazy(() =>
  import('../modules/supervisor/SupervisorPortal').then((m) => ({
    default: m.SupervisorPortal || (m as unknown as { default: typeof m.SupervisorPortal }).default,
  }))
);
const EdaraPortal = React.lazy(() =>
  import('../modules/edara/EdaraPortal').then((m) => ({
    default: m.EdaraPortal || (m as unknown as { default: typeof m.EdaraPortal }).default,
  }))
);

const NOOP = () => {};
const DUMMY_TAKING_PHOTO_REF = { current: false };

initGlobalErrorLogger();

export default function AppRoot() {
  const insets = useSafeAreaInsets();
  const topInset = insets.top > 0 ? insets.top : Platform.OS === 'android' ? RNStatusBar.currentHeight || 0 : 0;

  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  const [showBiometricOptIn, setShowBiometricOptIn] = useState(false);
  const isDarkMode = themeMode === 'dark';
  const colors: ThemeColors = useMemo(() => getDelegateThemeColors(isDarkMode), [isDarkMode]);

  const [lang, setLang] = useState<Language>('ar');
  const t = translations[lang];
  const isRTL = lang === 'ar' || lang === 'ur';
  const rootUpdates = useAppUpdates(isRTL, lang);

  const [activeModule, setActiveModule] = useState<UserModuleType | null>(null);
  const [rootAlertConfig, setRootAlertConfig] = useState<AlertModalConfig | null>(null);

  const toggleTheme = useCallback(async () => {
    setThemeMode((prev) => {
      const nextMode = prev === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem('@aams_theme_mode', nextMode).catch(() => {});
      return nextMode;
    });
  }, []);

  const handleSetLanguage = useCallback(async (newLang: Language) => {
    setLang(newLang);
    await saveStoredLanguage(newLang);
  }, []);

  const auth = useAuthSession({
    lang,
    isRTL,
    t,
    currentTab: 'home',
    setCurrentTab: NOOP,
    setAlertConfig: setRootAlertConfig,
    setEnteredMotorcycle: NOOP,
    setOrdersCount: NOOP,
    isTakingPhotoRef: DUMMY_TAKING_PHOTO_REF,
    fetchViolations: NOOP,
  });

  const {
    employee,
    setEmployee,
    loading,
    submitting,
    loginError,
    activeSession,
    setActiveSession,
    historySessions,
    setHistorySessions,
    selectedHistorySession,
    setSelectedHistorySession,
    loadingHistory,
    setLoadingHistory,
    refreshing,
    checkSession,
    fetchHistory,
    onRefresh,
    handleLogin,
    handleOtpSuccess,
    handleLogout,
  } = auth;

  // Initialize stored portal & session check ONLY ONCE on root mount
  useEffect(() => {
    getStoredModule().then((stored) => {
      if (stored) setActiveModule(stored);
    });
    checkSession();
  }, []);

  // Role Resolution & Routing
  const roleResolution = useMemo(() => resolveUserRoles(employee), [employee]);

  useEffect(() => {
    if (employee) {
      getStoredModule().then((stored) => {
        if (stored && roleResolution.availableModules.includes(stored)) {
          setActiveModule(stored);
        } else {
          setActiveModule(roleResolution.activeModule);
        }
      });
    }
  }, [employee?.id, roleResolution.activeModule]);

  useEffect(() => {
    if (employee?.id && !loading && !rootUpdates.updateModalVisible) {
      trackAppOpenAndMaybePromptReview();
    }
  }, [employee?.id, loading, rootUpdates.updateModalVisible]);

  useEffect(() => {
    if (!employee?.id || loading || rootUpdates.updateModalVisible || employee.must_change_password) {
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    (async () => {
      await recordAuthenticatedAppUse();
      const shouldShow = await shouldShowBiometricOptInModal();
      if (!cancelled && shouldShow) {
        timer = setTimeout(() => {
          if (!cancelled) setShowBiometricOptIn(true);
        }, 900);
      }
    })();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [employee?.id, employee?.must_change_password, loading, rootUpdates.updateModalVisible]);

  useEffect(() => {
    if (employee?.id) {
      notificationService.initNotifications(employee.id).catch(() => {});
    }
  }, [employee?.id]);

  const onUpdateEmployee = useCallback(async (updated: EmployeeProfile) => {
    setEmployee(updated);
    await saveCachedUser(updated);
  }, [setEmployee]);

  const handleSelectModule = useCallback((mod: UserModuleType) => {
    if (!roleResolution.availableModules.includes(mod)) {
      return;
    }
    setActiveModule(mod);
    saveStoredModule(mod);
  }, [roleResolution.availableModules]);

  if (loading) {
    return (
      <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} hidden={false} />
        {activeModule === 'supervisor' ? (
          <DashboardSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} includeHeader topInset={topInset} />
        ) : (
          <HomeScreenSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} includeHeader topInset={topInset} />
        )}
      </SafeAreaView>
    );
  }

  if (!employee) {
    return (
      <ModuleErrorBoundary moduleName="تسجيل الدخول" colors={colors}>
        <LoginScreen
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          t={t}
          lang={lang}
          onSetLang={handleSetLanguage}
          onLogin={handleLogin}
          onOtpSuccess={handleOtpSuccess}
          loginError={loginError}
          submitting={submitting}
        />
        {Boolean(rootAlertConfig) && (
          <ActionAlertBottomSheet
            config={rootAlertConfig}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onClose={() => setRootAlertConfig(null)}
          />
        )}
      </ModuleErrorBoundary>
    );
  }

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} hidden={false} />
      {/* Seamless feathered status bar veil when header glides away on scroll (zero hard bottom line) */}
      <View
        style={[
          styles.statusBarCover,
          {
            height: topInset + 18,
            zIndex: 20,
            backgroundColor: 'transparent',
            ...({
              experimental_backgroundImage: isDarkMode
                ? 'linear-gradient(180deg, rgba(0, 0, 0, 0.52) 0%, rgba(0, 0, 0, 0.22) 55%, rgba(0, 0, 0, 0) 100%)'
                : 'linear-gradient(180deg, rgba(247, 247, 248, 0.95) 0%, rgba(247, 247, 248, 0.72) 55%, rgba(247, 247, 248, 0) 100%)',
            } as any),
          },
        ]}
        pointerEvents="none"
      />

      {/* Lazy Authorized Portal Rendering (Role-Isolated per Guard) */}
      <Suspense
        fallback={
          activeModule === 'supervisor' ? (
            <DashboardSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} includeHeader topInset={topInset} />
          ) : (
            <HomeScreenSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} includeHeader topInset={topInset} />
          )
        }
      >
        {activeModule === 'supervisor' && roleResolution.canAccessSupervisor ? (
          <ModuleErrorBoundary moduleName="بوابة الإشراف" colors={colors}>
            <SupervisorPortal
              employee={employee}
              colors={colors}
              isDarkMode={isDarkMode}
              lang={lang}
              t={t}
              isRTL={isRTL}
              topInset={topInset}
              activeModule={activeModule}
              onSelectModule={handleSelectModule}
              onLogout={handleLogout}
              onToggleTheme={toggleTheme}
              onUpdateEmployee={onUpdateEmployee}
            />
          </ModuleErrorBoundary>
        ) : activeModule === 'edara' && roleResolution.canAccessEdara ? (
          <ModuleErrorBoundary moduleName="بوابة الإدارة" colors={colors}>
            <EdaraPortal
              employee={employee}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              topInset={topInset}
              activeModule={activeModule}
              onSelectModule={handleSelectModule}
              onLogout={handleLogout}
              onToggleTheme={toggleTheme}
            />
          </ModuleErrorBoundary>
        ) : activeModule === 'mandob' && roleResolution.canAccessMandob ? (
          <ModuleErrorBoundary moduleName="بوابة المندوب" colors={colors}>
            <MandobPortal
              employee={employee}
              colors={colors}
              isDarkMode={isDarkMode}
              lang={lang}
              t={t}
              isRTL={isRTL}
              topInset={topInset}
              activeModule={activeModule}
              onSelectModule={handleSelectModule}
              onLogout={handleLogout}
              onToggleTheme={toggleTheme}
              onUpdateEmployee={onUpdateEmployee}
              onSetLang={handleSetLanguage}
              activeSession={activeSession}
              setActiveSession={setActiveSession}
              historySessions={historySessions}
              setHistorySessions={setHistorySessions}
              selectedHistorySession={selectedHistorySession}
              setSelectedHistorySession={setSelectedHistorySession}
              loadingHistory={loadingHistory}
              setLoadingHistory={setLoadingHistory}
              refreshing={refreshing}
              onRefresh={onRefresh}
              checkSession={checkSession}
              fetchHistory={fetchHistory}
            />
          </ModuleErrorBoundary>
        ) : (
          <HomeScreenSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} includeHeader topInset={topInset} />
        )}
      </Suspense>

      {Boolean(rootAlertConfig) && (
        <ModuleErrorBoundary moduleName="تنبيهات النظام" colors={colors} fallback={null}>
          <ActionAlertBottomSheet
            config={rootAlertConfig}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onClose={() => setRootAlertConfig(null)}
          />
        </ModuleErrorBoundary>
      )}

      {rootUpdates.updateModalVisible && (
        <ModuleErrorBoundary moduleName="تحديث التطبيق" colors={colors} fallback={null}>
          <AppUpdateBottomSheet
            visible={rootUpdates.updateModalVisible}
            state={rootUpdates.updateState}
            errorMessage={rootUpdates.updateError}
            storeTitle={rootUpdates.storeTitle}
            storeButtonText={rootUpdates.storeButtonText}
            lang={lang}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onApplyUpdate={rootUpdates.handleApplyUpdate}
            onCheckAgain={() => rootUpdates.handleCheckForUpdates(true)}
            onClose={() => rootUpdates.setUpdateModalVisible(false)}
          />
        </ModuleErrorBoundary>
      )}
      {showBiometricOptIn && employee && (
        <ModuleErrorBoundary moduleName="تفعيل البصمة" colors={colors} fallback={null}>
          <BiometricOptInModal
            visible={showBiometricOptIn}
            employee={employee}
            lang={lang}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onClose={() => setShowBiometricOptIn(false)}
          />
        </ModuleErrorBoundary>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  statusBarCover: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 40 },
});
