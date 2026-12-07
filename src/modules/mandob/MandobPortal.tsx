import React, { useState, useRef, useCallback, useEffect, Suspense } from 'react';
import { Animated, StyleSheet, DeviceEventEmitter, AppState, Platform, BackHandler } from 'react-native';
import { hasGroceryPermission } from '../../features/grocery/groceryApi';
import { DashboardSkeleton } from '../../components/skeletons/Dashboard';

const GroceryDashboardScreen = React.lazy(() =>
  import('../../features/grocery/GroceryDashboardScreen').then((m) => ({
    default: m.GroceryDashboardScreen,
  }))
);
import { TargetConfettiOverlay } from './screens/home/TargetConfettiOverlay';
import { AddLocalizedNameSheet } from '../../components/modals/profile/AddLocalizedName';
import { ForcePinSetupSheet } from '../../components/modals/auth/ForcePinSetup';
import { EmployeeProfile, WorkSession, TabType, Language, ThemeColors } from '../../types/delegate';
import { HomeHeader } from '../../components/HomeHeader';
import { CoinovaHeaderBackdrop, CoinovaAmbientScrollWash } from '../../components/common/CoinovaHeaderBackdrop';
import { DelegateSubPageHeader } from './components/DelegateSubPageHeader';
import { DelegateTabContentRouter } from './router/TabContentRouter';
import { DelegateModalsPortal } from './modals/ModalsPortal';
import { NotificationsBottomSheet } from '../../components/modals/common/Notifications';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { formatDelegateTimeStr, formatDelegateDateStr } from '../../constants/delegateTheme';
import { formatImageUrl, saveCachedUser } from '../../services/api';
import { useBroadcasts } from './hooks/useBroadcasts';
import { useAppUpdates } from '../../hooks/app/useAppUpdates';
import { usePushNotifications } from './hooks/usePushNotifications';
import { useShiftWorkflow } from '../../hooks/shift/useShiftWorkflow';
import { useViolations } from './hooks/useViolations';
import { useAdvances } from './hooks/useAdvances';
import { useCollapsibleHomeHeader, HOME_HEADER_HEIGHT } from '../../hooks/app/useCollapsibleHomeHeader';
import { useDelegateAppLifecycle } from './hooks/useDelegateAppLifecycle';
import { useShiftController } from './features/shift/hooks/useShiftController';
import { useMonthlyPerformance } from '../../features/performance/useMonthlyPerformance';
import { UserModuleType } from '../../guards/RoleRouter';
import { useMandobModalsState } from './hooks/useMandobModalsState';
import { useMandobPortalEffects } from './hooks/useMandobPortalEffects';
import { ShiftReadinessSheet } from './components/ShiftReadinessSheet';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as ImagePicker from 'expo-image-picker';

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
  employee, colors, isDarkMode, lang, t, isRTL, topInset, activeModule, onSelectModule,
  onLogout, onToggleTheme, onUpdateEmployee, onSetLang,
  activeSession, setActiveSession, historySessions, setHistorySessions,
  selectedHistorySession, setSelectedHistorySession, loadingHistory, setLoadingHistory,
  refreshing, onRefresh, checkSession, fetchHistory,
}) => {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [showGrocery, setShowGrocery] = useState(false);
  const canOpenGrocery = hasGroceryPermission(employee);

  useEffect(() => {
    if (!canOpenGrocery) return;
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_GROCERY', () => {
      setShowGrocery(true);
    });
    return () => sub.remove();
  }, [canOpenGrocery]);

  useEffect(() => {
    if (!showGrocery) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowGrocery(false);
      return true;
    });
    return () => sub.remove();
  }, [showGrocery]);
  const [isSessionSyncing, setIsSessionSyncing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedHistoryMonthKey, setSelectedHistoryMonthKey] = useState<string>('');
  const [selectedHistoryMonthLabel, setSelectedHistoryMonthLabel] = useState<string>('');
  const [mainScrollEnabled, setMainScrollEnabled] = useState(true);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const mainScrollRef = useRef<any>(null);
  const sharedTakingPhotoRef = useRef(false);
  const savedHomeScrollYRef = useRef(0);

  const modals = useMandobModalsState(mainScrollRef);
  const shiftWorkflow = useShiftWorkflow(employee, activeSession, currentTab);
  const violationsState = useViolations(employee?.id);

  const shiftController = useShiftController({
    employee,
    setEmployee: onUpdateEmployee as any,
    activeSession,
    setActiveSession,
    setIsSessionSyncing,
    setSubmitting,
    setCurrentTab,
    mainScrollRef,
    setAlertConfig: modals.setAlertConfig,
    setShowPlateScannerModal: modals.setShowPlateScannerModal,
    setOilChangeModalState: modals.setOilChangeModalState,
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
  const perf = useMonthlyPerformance(
    historySessions, activeSession, shiftWorkflow.endKm,
    violationsState.violations, employee, lang, advancesState.approvedThisMonth
  );
  const isHomeDataReady = !loadingHistory && !isSessionSyncing && !refreshing && historySessions.length > 0;
  const hasConfirmedMotorcycle = Boolean(
    activeSession || (shiftWorkflow.isPlateConfirmed && shiftWorkflow.enteredMotorcycle?.trim())
  );

  const updates = useAppUpdates(isRTL, undefined, false);
  const broadcasts = useBroadcasts(employee, lang, (bike) => {
    modals.setOilChangeModalState({
      visible: true,
      bikeNumber: bike || shiftWorkflow.enteredMotorcycle || employee?.motorcycle_number || '',
    });
  });

  usePushNotifications({
    employee, setCurrentTab, mainScrollRef, setHistorySessions,
    setSelectedHistorySession, setLoadingHistory,
    setActiveBroadcast: broadcasts.setActiveBroadcast,
    setShowBroadcastModal: broadcasts.setShowBroadcastModal,
    fetchViolations: violationsState.fetchViolations,
    setSelectedHistoryMonthKey, setSelectedHistoryMonthLabel, lang,
  });

  useMandobPortalEffects({
    employee, currentTab, setCurrentTab, activeSession, historySessions,
    loadingHistory, setLoadingHistory, fetchHistory,
    isTargetAchieved: perf.isTargetAchieved, isHomeDataReady, hasConfirmedMotorcycle, lang,
    setShowHomeConfetti: modals.setShowHomeConfetti,
    triggerConfetti: modals.triggerConfetti,
    setUnreadNotifCount: modals.setUnreadNotifCount,
  });

  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(currentTab, savedHomeScrollYRef);
  const handleTrackedHomeScroll = useCallback((event: any) => {
    if (currentTab === 'home') {
      savedHomeScrollYRef.current = Math.max(0, event?.nativeEvent?.contentOffset?.y || 0);
    }
    handleHomeScroll(event);
  }, [currentTab, handleHomeScroll]);

  useDelegateAppLifecycle({
    loading: false, markInteractive: () => {}, setThemeMode: () => {}, setLang: onSetLang,
    checkSession, currentTab, setCurrentTab,
    previewPhoto: modals.previewPhoto, setPreviewPhoto: modals.setPreviewPhoto,
    showQrModal: modals.showQrModal, setShowQrModal: modals.setShowQrModal,
    showLangModal: modals.showLangModal, setShowLangModal: modals.setShowLangModal,
    successModalData: modals.successModalData, closeSuccessModal: modals.closeSuccessModal,
    setSelectedHistoryMonthKey, setSelectedHistoryMonthLabel,
    mainScrollRef, homeScrollYRef: savedHomeScrollYRef, hasConfirmedMotorcycle, setKeyboardOffset,
  });

  const formatTimeStr = useCallback((iso?: string) => formatDelegateTimeStr(iso, lang), [lang]);
  const [showReadinessSheet, setShowReadinessSheet] = useState(false);

  const verifyCriticalPermissions = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      const [loc, gps, notif, cam] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.hasServicesEnabledAsync().catch(() => true),
        Notifications.getPermissionsAsync(),
        ImagePicker.getCameraPermissionsAsync(),
      ]);
      const missingCritical =
        loc.status !== 'granted' || !gps || notif.status !== 'granted' || !cam.granted;
      if (missingCritical) {
        setShowReadinessSheet(true);
      }
    } catch {}
  }, []);

  useEffect(() => {
    void verifyCriticalPermissions();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void verifyCriticalPermissions();
    });
    return () => sub.remove();
  }, [verifyCriticalPermissions, activeSession?.id]);
  const formatDateStr = useCallback((iso?: string) => formatDelegateDateStr(iso, lang), [lang]);
  const rawEmpPhoto =
    employee?.personal_image || (employee as any)?.avatar || (employee as any)?.google_avatar ||
    (employee as any)?.photo || (employee as any)?.image || null;
  const empPhotoUrl = formatImageUrl(rawEmpPhoto);

  return (
    <>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />
      <DelegateTabContentRouter
        activeModule={activeModule} onSelectModule={onSelectModule}
        currentTab={currentTab} setCurrentTab={setCurrentTab}
        employee={employee} empPhotoUrl={empPhotoUrl} activeSession={activeSession}
        isSessionSyncing={isSessionSyncing} historySessions={historySessions}
        selectedHistorySession={selectedHistorySession} setSelectedHistorySession={setSelectedHistorySession}
        loadingHistory={loadingHistory} selectedHistoryMonthKey={selectedHistoryMonthKey}
        setSelectedHistoryMonthKey={setSelectedHistoryMonthKey}
        setSelectedHistoryMonthLabel={setSelectedHistoryMonthLabel}
        refreshing={refreshing}
        onRefresh={async () => {
          DeviceEventEmitter.emit('AAMS_REFRESH_OIL_STATUS');
          await Promise.all([onRefresh(), violationsState.fetchViolations(), advancesState.fetchAdvances()]);
        }}
        checkSession={checkSession} fetchHistory={fetchHistory as any}
        {...violationsState} {...advancesState} {...perf} {...shiftWorkflow} {...shiftController}
        submitting={submitting}
        setOilChangeModalState={modals.setOilChangeModalState}
        setShowPlateScannerModal={modals.setShowPlateScannerModal}
        setShowTargetCelebrationModal={() => { if (perf.isTargetAchieved) modals.triggerConfetti(); }}
        setShowQrModal={modals.setShowQrModal}
        setShowLangModal={modals.setShowLangModal}
        toggleTheme={async () => { await onToggleTheme(); }}
        handleCheckForUpdates={updates.handleCheckForUpdates}
        setMainScrollEnabled={setMainScrollEnabled}
        handleLogout={onLogout}
        setPreviewPhoto={modals.setPreviewPhoto}
        onUpdateEmployee={async (emp) => { await onUpdateEmployee(emp); }}
        mainScrollRef={mainScrollRef} mainScrollEnabled={mainScrollEnabled}
        handleHomeScroll={handleTrackedHomeScroll} topInset={topInset} keyboardOffset={keyboardOffset}
        formatTimeStr={formatTimeStr} formatDateStr={formatDateStr}
        colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} lang={lang} t={t}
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
                employee={employee} empPhotoUrl={empPhotoUrl} colors={colors} isRTL={isRTL} lang={lang}
                onPressProfile={() => setCurrentTab('profile')}
                onPressAddLocalizedName={() => modals.setShowAddNameSheet(true)}
                onPressQr={() => modals.setShowQrModal(true)}
                onPressNotifications={() => modals.setShowNotificationsSheet(true)}
                unreadNotificationsCount={modals.unreadNotifCount}
              />
            </ModuleErrorBoundary>
          ) : (
            <ModuleErrorBoundary moduleName="شريط الصفحة الفرعية" colors={colors} fallback={null}>
              <DelegateSubPageHeader
                currentTab={currentTab} activeSession={activeSession}
                hasConfirmedMotorcycle={hasConfirmedMotorcycle}
                selectedHistoryMonthKey={selectedHistoryMonthKey}
                selectedHistoryMonthLabel={selectedHistoryMonthLabel}
                setSelectedHistoryMonthKey={setSelectedHistoryMonthKey}
                setSelectedHistoryMonthLabel={setSelectedHistoryMonthLabel}
                setCurrentTab={setCurrentTab}
                onPressQr={() => modals.setShowQrModal(true)}
                onPressVehicleLicense={
                  shiftWorkflow.activeBikeRegistrationImage
                    ? () => {
                        const url = formatImageUrl(shiftWorkflow.activeBikeRegistrationImage);
                        if (url) modals.setPreviewPhoto({ url, title: isRTL ? 'رخصة / استمارة الدباب' : 'Motorcycle Registration', rotate: true });
                      }
                    : undefined
                }
                topInset={topInset} isRTL={isRTL} lang={lang} colors={colors} t={t}
              />
            </ModuleErrorBoundary>
          )}
        </Animated.View>
      </Animated.View>

      <DelegateModalsPortal
        employee={employee} activeSession={activeSession} colors={colors} isDarkMode={isDarkMode}
        isRTL={isRTL} lang={lang} t={t} mainScrollRef={mainScrollRef} setCurrentTab={setCurrentTab}
        setSelectedHistoryMonthKey={setSelectedHistoryMonthKey}
        setSelectedHistoryMonthLabel={setSelectedHistoryMonthLabel}
        showQrModal={modals.showQrModal} setShowQrModal={modals.setShowQrModal}
        showLangModal={modals.showLangModal} setShowLangModal={modals.setShowLangModal}
        handleSetLanguage={async (l) => { await onSetLang(l); }}
        previewPhoto={modals.previewPhoto} setPreviewPhoto={modals.setPreviewPhoto}
        successModalData={modals.successModalData}
        backdropOpacity={modals.backdropOpacity} sheetTranslateY={modals.sheetTranslateY}
        formatTimeStr={formatTimeStr} closeSuccessModal={modals.closeSuccessModal}
        alertConfig={modals.alertConfig} setAlertConfig={modals.setAlertConfig}
        oilChangeModalState={modals.oilChangeModalState}
        setOilChangeModalState={modals.setOilChangeModalState}
        {...updates} {...broadcasts}
        showPlateScannerModal={modals.showPlateScannerModal}
        handleClosePlateScanner={shiftController.handleClosePlateScanner}
        handleProcessPlateScan={shiftController.handleProcessPlateScan}
        isScanningPlate={shiftWorkflow.isScanningPlate}
      />

      <NotificationsBottomSheet
        visible={modals.showNotificationsSheet} employee={employee} portal="mandob"
        onClose={() => modals.setShowNotificationsSheet(false)}
        onUnreadCountChange={modals.setUnreadNotifCount}
        colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} lang={lang}
      />

      <AddLocalizedNameSheet
        visible={modals.showAddNameSheet} lang={lang} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL}
        onClose={() => modals.setShowAddNameSheet(false)}
        onSaved={async (updatedJson) => {
          const updated = { ...employee, localized_names: updatedJson };
          await saveCachedUser(updated);
          await onUpdateEmployee(updated);
        }}
      />

      <ForcePinSetupSheet employee={employee} onUpdateEmployee={onUpdateEmployee} lang={lang} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />
      <ShiftReadinessSheet
        visible={showReadinessSheet}
        onClose={() => setShowReadinessSheet(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />
      <TargetConfettiOverlay visible={modals.showHomeConfetti && currentTab === 'home' && perf.isTargetAchieved} triggerKey={modals.confettiKey} onFinish={() => modals.setShowHomeConfetti(false)} />

      {showGrocery && canOpenGrocery && (
        <Animated.View style={styles.groceryOverlay}>
          <ModuleErrorBoundary
            moduleName="حساب البقالة"
            colors={colors}
            onReset={() => setShowGrocery(false)}
          >
            <Suspense fallback={<DashboardSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />}>
              <GroceryDashboardScreen
                employee={employee}
                colors={colors}
                isDarkMode={isDarkMode}
                topInset={topInset}
                onBack={() => setShowGrocery(false)}
              />
            </Suspense>
          </ModuleErrorBoundary>
        </Animated.View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  homeHeaderAnimated: { position: 'absolute', left: 0, right: 0, zIndex: 30, elevation: 0 },
  groceryOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90, elevation: 20 },
});
export default MandobPortal;
