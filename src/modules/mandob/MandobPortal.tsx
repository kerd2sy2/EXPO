import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { View, ScrollView, Animated, StyleSheet, DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TargetConfettiOverlay } from './screens/home/TargetConfettiOverlay';
import { AddLocalizedNameSheet } from '../../components/modals/profile/AddLocalizedName';
import { ForcePinSetupSheet } from '../../components/modals/auth/ForcePinSetup';
import {
  EmployeeProfile,
  WorkSession,
  TabType,
  Language,
  ThemeColors,
  SuccessModalData,
  PreviewPhotoData,
} from '../../types/delegate';
import { HomeHeader } from '../../components/HomeHeader';
import { CoinovaHeaderBackdrop, CoinovaAmbientScrollWash } from '../../components/common/CoinovaHeaderBackdrop';
import { DelegateSubPageHeader } from '../../components/navigation/DelegateSubPageHeader';
import { DelegateTabContentRouter } from './router/TabContentRouter';
import { AlertModalConfig } from '../../components/modals/common/ActionAlert';
import { DelegateModalsPortal } from './modals/ModalsPortal';
import { NotificationsBottomSheet } from '../../components/modals/common/Notifications';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { formatDelegateTimeStr, formatDelegateDateStr } from '../../constants/delegateTheme';
import { formatImageUrl, saveCachedUser, saveStoredLanguage } from '../../services/api';
import { notificationService } from '../../services/notifications/notifications';

import { useBroadcasts } from '../../hooks/domain/useBroadcasts';
import { useAppUpdates } from '../../hooks/app/useAppUpdates';
import { usePushNotifications } from '../../hooks/domain/usePushNotifications';
import { syncShiftStartReminders } from '../../services/shift/reminder';
import { useShiftWorkflow } from '../../hooks/shift/useShiftWorkflow';
import { useViolations } from '../../hooks/domain/useViolations';
import { useAdvances } from '../../hooks/domain/useAdvances';
import { useCollapsibleHomeHeader, HOME_HEADER_HEIGHT } from '../../hooks/app/useCollapsibleHomeHeader';
import { useDelegateAppLifecycle } from '../../hooks/app/useDelegateAppLifecycle';
import { useShiftController } from '../../features/shift/hooks/useShiftController';
import { useMonthlyPerformance } from '../../features/performance/useMonthlyPerformance';
import { UserModuleType } from '../../guards/RoleRouter';

export interface MandobPortalProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  lang: Language;
  t: any;
  isRTL: boolean;
  topInset: number;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onLogout: () => void;
  onToggleTheme: () => Promise<void> | void;
  onUpdateEmployee: (emp: EmployeeProfile) => Promise<void> | void;
  onSetLang: (lang: Language) => Promise<void> | void;
  // Session methods passed from root
  activeSession: WorkSession | null;
  setActiveSession: React.Dispatch<React.SetStateAction<WorkSession | null>>;
  historySessions: WorkSession[];
  setHistorySessions: React.Dispatch<React.SetStateAction<WorkSession[]>>;
  selectedHistorySession: WorkSession | null;
  setSelectedHistorySession: React.Dispatch<React.SetStateAction<WorkSession | null>>;
  loadingHistory: boolean;
  setLoadingHistory: React.Dispatch<React.SetStateAction<boolean>>;
  refreshing: boolean;
  onRefresh: () => Promise<void> | void;
  checkSession: () => Promise<void>;
  fetchHistory: (id: string, arg?: any) => Promise<void>;
}

export const MandobPortal: React.FC<MandobPortalProps> = ({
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
  onSetLang,
  activeSession,
  setActiveSession,
  historySessions,
  setHistorySessions,
  selectedHistorySession,
  setSelectedHistorySession,
  loadingHistory,
  setLoadingHistory,
  refreshing,
  onRefresh,
  checkSession,
  fetchHistory,
}) => {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [isSessionSyncing, setIsSessionSyncing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showPlateScannerModal, setShowPlateScannerModal] = useState(false);
  const [oilChangeModalState, setOilChangeModalState] = useState<{ visible: boolean; bikeNumber: string }>({ visible: false, bikeNumber: '' });
  const [confettiKey, setConfettiKey] = useState(0);
  const [showHomeConfetti, setShowHomeConfetti] = useState(false);
  const [showAddNameSheet, setShowAddNameSheet] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showNotificationsSheet, setShowNotificationsSheet] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [showLangModal, setShowLangModal] = useState(false);
  const [showDiagnosticsModal, setShowDiagnosticsModal] = useState(false);

  const [previewPhoto, setPreviewPhoto] = useState<PreviewPhotoData | null>(null);
  const [successModalData, setSuccessModalData] = useState<SuccessModalData | null>(null);
  const [alertConfig, setAlertConfig] = useState<AlertModalConfig | null>(null);

  const [selectedHistoryMonthKey, setSelectedHistoryMonthKey] = useState<string>('');
  const [selectedHistoryMonthLabel, setSelectedHistoryMonthLabel] = useState<string>('');
  const [mainScrollEnabled, setMainScrollEnabled] = useState(true);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const mainScrollRef = useRef<any>(null);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(600)).current;

  const enteredMotoSetterRef = useRef<any>(null);
  const ordersCountSetterRef = useRef<any>(null);
  const fetchViolationsRef = useRef<any>(null);
  const sharedTakingPhotoRef = useRef(false);

  const shiftWorkflow = useShiftWorkflow(employee, activeSession, currentTab);
  enteredMotoSetterRef.current = shiftWorkflow.setEnteredMotorcycle;
  ordersCountSetterRef.current = shiftWorkflow.setOrdersCount;
  const violationsState = useViolations(employee?.id);
  fetchViolationsRef.current = violationsState.fetchViolations;

  const shiftController = useShiftController({
    employee,
    setEmployee: onUpdateEmployee as any,
    activeSession,
    setActiveSession,
    setIsSessionSyncing,
    setSubmitting,
    setCurrentTab,
    mainScrollRef,
    setAlertConfig,
    setShowPlateScannerModal,
    setOilChangeModalState,
    setSelectedHistoryMonthKey,
    setSelectedHistoryMonthLabel,
    fetchHistory,
    lang,
    isRTL,
    t,
    ...shiftWorkflow,
    isTakingPhotoRef: sharedTakingPhotoRef,
  });

  useEffect(() => {
    sharedTakingPhotoRef.current = shiftWorkflow.isTakingPhotoRef.current;
  });

  const advancesState = useAdvances(employee?.id);
  const perf = useMonthlyPerformance(historySessions, activeSession, shiftWorkflow.endKm, violationsState.violations, employee, lang, advancesState.approvedThisMonth);
  const isHomeDataReady =
    !loadingHistory && !isSessionSyncing && !refreshing && historySessions.length > 0;

  useEffect(() => {
    if (!employee || !perf.isTargetAchieved || currentTab !== 'home' || !isHomeDataReady) {
      setShowHomeConfetti(false);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const now = new Date();
    const storageKey = `@aams_target_confetti_${employee.id}_${now.getFullYear()}-${now.getMonth() + 1}`;

    AsyncStorage.getItem(storageKey)
      .then((lastStr) => {
        if (cancelled) return;
        const lastTs = lastStr ? Number(lastStr) : 0;
        const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
        if (lastTs && Date.now() - lastTs < TWENTY_FOUR_HOURS) {
          return;
        }
        requestAnimationFrame(() => {
          timer = setTimeout(() => {
            if (cancelled) return;
            AsyncStorage.setItem(storageKey, String(Date.now())).catch(() => {});
            setConfettiKey((k) => k + 1);
            setShowHomeConfetti(true);
          }, 400);
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [employee?.id, perf.isTargetAchieved, currentTab, isHomeDataReady]);

  const updates = useAppUpdates(isRTL, undefined, false);
  const broadcasts = useBroadcasts(employee, lang, (bike) => {
    setOilChangeModalState({
      visible: true,
      bikeNumber: bike || shiftWorkflow.enteredMotorcycle || employee?.motorcycle_number || '',
    });
  });

  usePushNotifications({
    employee,
    setCurrentTab,
    mainScrollRef,
    setHistorySessions,
    setSelectedHistorySession,
    setLoadingHistory,
    setActiveBroadcast: broadcasts.setActiveBroadcast,
    setShowBroadcastModal: broadcasts.setShowBroadcastModal,
    fetchViolations: violationsState.fetchViolations,
    setSelectedHistoryMonthKey,
    setSelectedHistoryMonthLabel,
    lang,
  });

  useEffect(() => {
    if (!employee?.id) return;
    if (loadingHistory && historySessions.length === 0) {
      fetchHistory(employee.id).catch(() => setLoadingHistory(false));
    }
  }, [employee?.id, loadingHistory, historySessions.length, fetchHistory, setLoadingHistory]);

  useEffect(() => {
    if (!employee?.id) return;
    notificationService.getPersonalNotifications('mandob').then((list) => {
      const unread = list.filter((n) => String(n.status || '').toLowerCase() === 'unread').length;
      setUnreadNotifCount(unread);
    }).catch(() => {});
  }, [employee?.id, currentTab]);

  useEffect(() => {
    syncShiftStartReminders({ employeeId: employee?.id, activeSession, historySessions, lang });
  }, [employee?.id, activeSession, historySessions, lang]);

  const savedHomeScrollYRef = useRef(0);
  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(currentTab, savedHomeScrollYRef);
  const handleTrackedHomeScroll = useCallback((event: any) => {
    if (currentTab === 'home') {
      savedHomeScrollYRef.current = Math.max(0, event?.nativeEvent?.contentOffset?.y || 0);
    }
    handleHomeScroll(event);
  }, [currentTab, handleHomeScroll]);

  const closeSuccessModal = useCallback((callback?: () => void) => {
    Animated.parallel([
      Animated.timing(backdropOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(sheetTranslateY, { toValue: 600, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setSuccessModalData(null);
      if (callback) callback();
      setTimeout(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }), 60);
    });
  }, [backdropOpacity, sheetTranslateY]);

  const hasConfirmedMotorcycle = Boolean(
    activeSession ||
      (shiftWorkflow.isPlateConfirmed && shiftWorkflow.enteredMotorcycle?.trim())
  );

  useEffect(() => {
    if (currentTab === 'shift' && !hasConfirmedMotorcycle) {
      setCurrentTab('home');
    }
  }, [currentTab, hasConfirmedMotorcycle]);

  useDelegateAppLifecycle({
    loading: false,
    markInteractive: () => {},
    setThemeMode: () => {},
    setLang: onSetLang,
    checkSession,
    currentTab,
    setCurrentTab,
    previewPhoto,
    setPreviewPhoto,
    showQrModal,
    setShowQrModal,
    showLangModal,
    setShowLangModal,
    successModalData,
    closeSuccessModal,
    setSelectedHistoryMonthKey,
    setSelectedHistoryMonthLabel,
    mainScrollRef,
    homeScrollYRef: savedHomeScrollYRef,
    hasConfirmedMotorcycle,
    setKeyboardOffset,
  });

  const formatTimeStr = useCallback((iso?: string) => formatDelegateTimeStr(iso, lang), [lang]);
  const formatDateStr = useCallback((iso?: string) => formatDelegateDateStr(iso, lang), [lang]);

  const rawEmpPhoto =
    employee?.personal_image || (employee as any)?.avatar || (employee as any)?.google_avatar ||
    (employee as any)?.photo || (employee as any)?.image || null;
  const empPhotoUrl = formatImageUrl(rawEmpPhoto);

  return (
    <>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />
      <DelegateTabContentRouter
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        employee={employee}
        empPhotoUrl={empPhotoUrl}
        activeSession={activeSession}
        isSessionSyncing={isSessionSyncing}
        historySessions={historySessions}
        selectedHistorySession={selectedHistorySession}
        setSelectedHistorySession={setSelectedHistorySession}
        loadingHistory={loadingHistory}
        selectedHistoryMonthKey={selectedHistoryMonthKey}
        setSelectedHistoryMonthKey={setSelectedHistoryMonthKey}
        setSelectedHistoryMonthLabel={setSelectedHistoryMonthLabel}
        refreshing={refreshing}
        onRefresh={async () => {
          DeviceEventEmitter.emit('AAMS_REFRESH_OIL_STATUS');
          await Promise.all([onRefresh(), violationsState.fetchViolations(), advancesState.fetchAdvances()]);
        }}
        checkSession={checkSession}
        fetchHistory={fetchHistory as any}
        {...violationsState}
        {...advancesState}
        {...perf}
        {...shiftWorkflow}
        {...shiftController}
        submitting={submitting}
        setOilChangeModalState={setOilChangeModalState}
        setShowPlateScannerModal={setShowPlateScannerModal}
        setShowTargetCelebrationModal={() => {
          if (perf.isTargetAchieved) {
            setConfettiKey((k) => k + 1);
            setShowHomeConfetti(true);
          }
        }}
        setShowQrModal={setShowQrModal}
        setShowLangModal={setShowLangModal}
        toggleTheme={async () => { await onToggleTheme(); }}
        handleCheckForUpdates={updates.handleCheckForUpdates}
        setShowDiagnosticsModal={setShowDiagnosticsModal}
        setMainScrollEnabled={setMainScrollEnabled}
        handleLogout={onLogout}
        setPreviewPhoto={setPreviewPhoto}
        onUpdateEmployee={async (emp) => { await onUpdateEmployee(emp); }}
        mainScrollRef={mainScrollRef}
        mainScrollEnabled={mainScrollEnabled}
        handleHomeScroll={handleTrackedHomeScroll}
        topInset={topInset}
        keyboardOffset={keyboardOffset}
        formatTimeStr={formatTimeStr}
        formatDateStr={formatDateStr}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
        t={t}
      />

      <Animated.View
        key={currentTab === 'home' ? 'mandob-home-hdr' : 'mandob-sub-hdr'}
        style={[
          styles.homeHeaderAnimated,
          { top: 0, height: topInset + HOME_HEADER_HEIGHT, paddingTop: topInset, backgroundColor: 'transparent', transform: [{ translateY: headerTranslateY }] },
        ]}
      >
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <Animated.View style={{ flex: 1, opacity: headerContentOpacity }}>
          {currentTab === 'home' ? (
            <ModuleErrorBoundary moduleName="شريط الرأس" colors={colors} fallback={null}>
              <HomeHeader
                employee={employee}
                empPhotoUrl={empPhotoUrl}
                colors={colors}
                isRTL={isRTL}
                lang={lang}
                onPressProfile={() => setCurrentTab('profile')}
                onLongPressProfile={__DEV__ ? () => setShowDiagnosticsModal(true) : undefined}
                onPressAddLocalizedName={() => setShowAddNameSheet(true)}
                onPressQr={() => setShowQrModal(true)}
                onPressNotifications={() => setShowNotificationsSheet(true)}
                unreadNotificationsCount={unreadNotifCount}
              />
            </ModuleErrorBoundary>
          ) : (
            <ModuleErrorBoundary moduleName="شريط الصفحة الفرعية" colors={colors} fallback={null}>
              <DelegateSubPageHeader
                currentTab={currentTab}
                activeSession={activeSession}
                hasConfirmedMotorcycle={hasConfirmedMotorcycle}
                selectedHistoryMonthKey={selectedHistoryMonthKey}
                selectedHistoryMonthLabel={selectedHistoryMonthLabel}
                setSelectedHistoryMonthKey={setSelectedHistoryMonthKey}
                setSelectedHistoryMonthLabel={setSelectedHistoryMonthLabel}
                setCurrentTab={setCurrentTab}
                onPressQr={() => setShowQrModal(true)}
                onPressVehicleLicense={
                  shiftWorkflow.activeBikeRegistrationImage
                    ? () => {
                        const url = formatImageUrl(shiftWorkflow.activeBikeRegistrationImage);
                        if (url) setPreviewPhoto({ url, title: isRTL ? 'رخصة / استمارة الدباب' : 'Motorcycle Registration', rotate: true });
                      }
                    : undefined
                }
                topInset={topInset}
                isRTL={isRTL}
                lang={lang}
                colors={colors}
                t={t}
              />
            </ModuleErrorBoundary>
          )}
        </Animated.View>
      </Animated.View>

      <DelegateModalsPortal
        employee={employee}
        activeSession={activeSession}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
        t={t}
        mainScrollRef={mainScrollRef}
        setCurrentTab={setCurrentTab}
        setSelectedHistoryMonthKey={setSelectedHistoryMonthKey}
        setSelectedHistoryMonthLabel={setSelectedHistoryMonthLabel}
        showQrModal={showQrModal}
        setShowQrModal={setShowQrModal}
        showLangModal={showLangModal}
        setShowLangModal={setShowLangModal}
        handleSetLanguage={async (l) => { await onSetLang(l); }}
        previewPhoto={previewPhoto}
        setPreviewPhoto={setPreviewPhoto}
        successModalData={successModalData}
        backdropOpacity={backdropOpacity}
        sheetTranslateY={sheetTranslateY}
        formatTimeStr={formatTimeStr}
        closeSuccessModal={closeSuccessModal}
        alertConfig={alertConfig}
        setAlertConfig={setAlertConfig}
        oilChangeModalState={oilChangeModalState}
        setOilChangeModalState={setOilChangeModalState}
        {...updates}
        {...broadcasts}
        showDiagnosticsModal={showDiagnosticsModal}
        setShowDiagnosticsModal={setShowDiagnosticsModal}
        showPlateScannerModal={showPlateScannerModal}
        handleClosePlateScanner={shiftController.handleClosePlateScanner}
        handleProcessPlateScan={shiftController.handleProcessPlateScan}
        isScanningPlate={shiftWorkflow.isScanningPlate}
      />

      <NotificationsBottomSheet
        visible={showNotificationsSheet}
        employee={employee}
        portal="mandob"
        onClose={() => setShowNotificationsSheet(false)}
        onUnreadCountChange={setUnreadNotifCount}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />

      <AddLocalizedNameSheet
        visible={showAddNameSheet}
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onClose={() => setShowAddNameSheet(false)}
        onSaved={async (updatedJson) => {
          const updated = { ...employee, localized_names: updatedJson };
          await saveCachedUser(updated);
          await onUpdateEmployee(updated);
        }}
      />

      <ForcePinSetupSheet employee={employee} onUpdateEmployee={onUpdateEmployee} lang={lang} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />
      <TargetConfettiOverlay visible={showHomeConfetti && currentTab === 'home' && perf.isTargetAchieved} triggerKey={confettiKey} onFinish={() => setShowHomeConfetti(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  homeHeaderAnimated: { position: 'absolute', left: 0, right: 0, zIndex: 30, elevation: 0 },
});
export default MandobPortal;
