import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Platform,
  StyleSheet,
  KeyboardAvoidingView,
  Animated,
  AppState,
  BackHandler,
  DeviceEventEmitter,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, WorkSession, TabType, Language, ThemeColors } from '../../types/delegate';
import { HomeHeader } from '../../components/HomeHeader';
import { CoinovaHeaderBackdrop, CoinovaAmbientScrollWash } from '../../components/common/CoinovaHeaderBackdrop';
import { SubPageHeader } from './components/SubPageHeader';
import { SupervisorTabContent } from './components/SupervisorTabContent';
import { AppModalsContainer } from './components/AppModalsContainer';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { useSupervisorDataSync } from './hooks/useSupervisorDataSync';
import { useShiftWorkflow } from '../../hooks/shift/useShiftWorkflow';
import { useAppAnalyticsAndDerivedState } from './hooks/useAppAnalyticsAndDerivedState';
import { useAppShiftMediaAndActions } from './hooks/useAppShiftMediaAndActions';
import { useAppUiAndModalsState } from './hooks/useAppUiAndModalsState';
import { useCollapsibleHomeHeader, HOME_HEADER_HEIGHT } from '../../hooks/app/useCollapsibleHomeHeader';
import { useAppUpdates } from '../../hooks/app/useAppUpdates';
import { AppUpdateBottomSheet } from '../../components/modals/common/AppUpdate';
import { NfcBikeKeyModal, useAutoNfcBikeListener } from '../../features/nfc-bike-key';
import { formatImageUrl, resolveEffectiveBranchId, saveStoredLanguage } from '../../services/api';
import { translations } from '../../constants/translations';
import { hasCustodyPermission } from '../../shared/services/custodyApi';
import { UserModuleType } from '../../guards/RoleRouter';

interface EshrafPortalProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  lang: Language;
  t: any;
  isRTL: boolean;
  initialTab?: TabType;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onLogout: () => void;
  onToggleTheme: () => void;
  onSwitchPortal: (portal: 'delegate' | 'eshraf' | 'custody' | 'edara') => void;
  onUpdateEmployee?: (emp: EmployeeProfile) => void;
}

export const EshrafPortal: React.FC<EshrafPortalProps> = ({
  employee, colors, isDarkMode, lang, t, isRTL, initialTab,
  activeModule, onSelectModule, onLogout, onToggleTheme, onSwitchPortal, onUpdateEmployee,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = insets.top > 0 ? insets.top : Platform.OS === 'android' ? 24 : 0;

  const [currentTab, setCurrentTab] = useState<TabType>(initialTab || 'home');
  const [activeLang, setActiveLang] = useState<Language>(lang);
  const [activeSession, setActiveSession] = useState<WorkSession | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showNfcModal, setShowNfcModal] = useState(false);
  const [autoScannedUid, setAutoScannedUid] = useState<string | null>(null);

  useAutoNfcBikeListener({
    enabled: !showNfcModal,
    onTagDiscovered: (uid) => {
      setAutoScannedUid(uid);
      setShowNfcModal(true);
    },
  });

  useEffect(() => {
    setActiveLang(lang);
  }, [lang]);

  const effectiveT = translations[activeLang] || t;
  const effectiveIsRTL = activeLang === 'ar' || activeLang === 'ur';

  const mainScrollRef = useRef<any>(null);
  const dashboardScrollRef = useRef<any>(null);

  const ui = useAppUiAndModalsState(mainScrollRef);
  const supervisorSync = useSupervisorDataSync(employee);
  const shift = useShiftWorkflow(employee, activeSession);
  const updates = useAppUpdates(effectiveIsRTL, undefined, false);
  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(currentTab);

  const effectiveBranchId = resolveEffectiveBranchId(employee) || undefined;
  const {
    fetchSupervisorData,
    fetchOperationsData,
    syncPendingRequests,
    hasLoadedSupervisorInitialRef,
  } = supervisorSync;

  // Auto-fetch supervisor & fleet operations data on mount, tab switch, or branch change
  useEffect(() => {
    if (!employee?.id) return;
    const isInitial = !hasLoadedSupervisorInitialRef.current;
    hasLoadedSupervisorInitialRef.current = true;
    const shouldForce = isInitial || currentTab === 'approvals';

    if (
      currentTab === 'home' ||
      currentTab === 'dashboard' ||
      currentTab === 'field' ||
      currentTab === 'approvals' ||
      currentTab === 'supervisor-report' ||
      currentTab === 'advance-request' ||
      currentTab === 'employees' ||
      currentTab === 'identifiers' ||
      currentTab === 'orders-review' ||
      currentTab === 'absences' ||
      currentTab === 'advances-disbursement' ||
      currentTab === 'operations' ||
      currentTab === 'oil-change' ||
      currentTab === 'fleet-oil'
    ) {
      fetchSupervisorData(!isInitial, shouldForce, effectiveBranchId);
    }

    if (
      currentTab === 'operations' ||
      currentTab === 'oil-change' ||
      currentTab === 'fleet-oil' ||
      currentTab === 'employees'
    ) {
      fetchOperationsData(!isInitial, isInitial, effectiveBranchId);
    }
  }, [
    currentTab,
    employee?.id,
    effectiveBranchId,
    fetchSupervisorData,
    fetchOperationsData,
    hasLoadedSupervisorInitialRef,
  ]);

  // Foreground resume & 20s periodic sync for live delegate requests
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && !shift.isTakingPhotoRef.current && employee?.id) {
        syncPendingRequests(true, effectiveBranchId);
      }
    });

    const timer = setInterval(() => {
      if (AppState.currentState === 'active' && !shift.isTakingPhotoRef.current && employee?.id) {
        syncPendingRequests(true, effectiveBranchId);
      }
    }, 45000);

    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [employee?.id, effectiveBranchId, shift.isTakingPhotoRef, syncPendingRequests]);

  // Android Hardware Back Button for sub-tabs and open modals
  useEffect(() => {
    const onBackPress = () => {
      if (ui.previewPhoto) {
        ui.setPreviewPhoto(null);
        return true;
      }
      if (ui.showQrModal) {
        ui.setShowQrModal(false);
        return true;
      }
      if (ui.showLangModal) {
        ui.setShowLangModal(false);
        return true;
      }
      if (currentTab !== 'home') {
        setCurrentTab('home');
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [currentTab, ui]);

  const derived = useAppAnalyticsAndDerivedState({
    employee,
    branchSessions: supervisorSync.branchSessions,
    historySessions: [],
    serverDashboardStats: supervisorSync.serverDashboardStats,
    branchDelegates: supervisorSync.branchDelegates,
    allBranchEmployees: supervisorSync.allBranchEmployees,
    workingDelegates: supervisorSync.workingDelegates,
    pendingSessions: supervisorSync.pendingSessions,
    vehicles: supervisorSync.vehicles,
    pendingMaintenance: supervisorSync.pendingMaintenance,
    pendingAdvances: supervisorSync.pendingAdvances,
    readNotifIds: ui.readNotifIds,
    activeSession,
    endKm: shift.endKm,
  });

  const shiftActions = useAppShiftMediaAndActions({
    lang: activeLang,
    isRTL: effectiveIsRTL,
    t: effectiveT,
    employee,
    setEmployee: (emp: any) => onUpdateEmployee?.(emp),
    activeSession,
    setActiveSession,
    setSubmitting,
    setCurrentTab,
    mainScrollRef,
    setAlertConfig: ui.setAlertConfig,
    setShowPlateScannerModal: ui.setShowPlateScannerModal,
    setOilChangeModalState: ui.setOilChangeModalState,
    setSelectedHistoryMonthKey: ui.setSelectedHistoryMonthKey,
    setSelectedHistoryMonthLabel: ui.setSelectedHistoryMonthLabel,
    fetchHistory: async (_id: string) => {},
    ...shift,
  });

  const rawEmpPhoto = employee?.personal_image || (employee as any)?.avatar || null;
  const empPhotoUrl = formatImageUrl(rawEmpPhoto);

  const isHomeTab = currentTab === 'home' || currentTab === 'dashboard';
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const handleManualRefresh = useCallback(async () => {
    setManualRefreshing(true);
    try { await supervisorSync.fetchSupervisorData(false, true, effectiveBranchId); }
    finally { setManualRefreshing(false); }
  }, [supervisorSync.fetchSupervisorData, effectiveBranchId]);

  return (
    <ModuleErrorBoundary moduleName="بوابة الإشراف الميداني" colors={colors}>
      <View style={[styles.container, { backgroundColor: 'transparent' }]}>
        <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />
        <KeyboardAvoidingView
          style={{ flex: 1, paddingTop: isHomeTab ? 0 : topInset }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SupervisorTabContent
            currentTab={currentTab}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={effectiveIsRTL}
            topInset={topInset}
            homeHeaderHeight={HOME_HEADER_HEIGHT}
            employee={employee}
            dashboardScrollRef={dashboardScrollRef}
            branchStats={derived.branchStats}
            branchScopedWorkingDelegates={derived.branchScopedWorkingDelegates}
            branchScopedDelegates={derived.branchScopedDelegates}
            pendingSessions={supervisorSync.pendingSessions}
            vehicles={supervisorSync.vehicles}
            todayApprovedOrdersCount={derived.todayApprovedOrdersCount}
            todayApprovedDistance={derived.todayApprovedDistance}
            todayApprovedFuel={derived.todayApprovedFuel}
            isInitialSupervisorLoading={supervisorSync.isInitialSupervisorLoading}
            loadingSupervisorData={supervisorSync.loadingSupervisorData}
            fetchSupervisorData={supervisorSync.fetchSupervisorData}
            handleHomeScroll={handleHomeScroll}
            setCurrentTab={setCurrentTab}
            handleNavigateToTab={shiftActions.handleNavigateToTab}
            setShowReportModal={ui.setShowReportModal}
            setReportInitialMode={ui.setReportInitialMode}
            setAdvanceInitialMode={ui.setAdvanceInitialMode}
            setShowOperationVideoModal={ui.setShowOperationVideoModal}
            openOhdaApp={() => onSwitchPortal('custody')}
            hasCustodyPermission={hasCustodyPermission}
            t={effectiveT}
            lang={activeLang}
            branchSessions={supervisorSync.branchSessions}
            handleOverrideSuccess={supervisorSync.handleOverrideSuccess}
            pendingAdvances={supervisorSync.pendingAdvances}
            pendingMaintenance={supervisorSync.pendingMaintenance}
            loadingApprovalsOnly={supervisorSync.loadingApprovalsOnly}
            refreshApprovalsOnly={supervisorSync.refreshApprovalsOnly}
            setPreviewPhoto={ui.setPreviewPhoto}
            targetApprovalSessionId={ui.targetApprovalSessionId}
            targetApprovalEmployeeId={ui.targetApprovalEmployeeId}
            setTargetApprovalSessionId={ui.setTargetApprovalSessionId}
            setTargetApprovalEmployeeId={ui.setTargetApprovalEmployeeId}
            setPendingSessions={supervisorSync.setPendingSessions}
            setPendingAdvances={supervisorSync.setPendingAdvances}
            setPendingMaintenance={supervisorSync.setPendingMaintenance}
            inventoryItems={supervisorSync.inventoryItems}
            loadingOperationsData={supervisorSync.loadingOperationsData}
            fetchOperationsData={supervisorSync.fetchOperationsData}
            handleVehicleDispensedOptimistic={supervisorSync.handleVehicleDispensedOptimistic}
            reportInitialMode={ui.reportInitialMode}
            advanceInitialMode={ui.advanceInitialMode}
            ordersDatePickerOpen={ui.ordersDatePickerOpen}
            setOrdersDatePickerOpen={ui.setOrdersDatePickerOpen}
            ordersSearchPickerOpen={ui.ordersSearchPickerOpen}
            setOrdersSearchPickerOpen={ui.setOrdersSearchPickerOpen}
            mainScrollRef={mainScrollRef}
            mainScrollEnabled={ui.mainScrollEnabled}
            keyboardOffset={ui.keyboardOffset}
            refreshing={manualRefreshing}
            onRefresh={handleManualRefresh}
            checkSession={() => {}}
            activeSession={activeSession}
            activeBikeRegistrationImage={shift.activeBikeRegistrationImage}
            empPhotoUrl={empPhotoUrl}
            setShowQrModal={ui.setShowQrModal}
            setShowLangModal={ui.setShowLangModal}
            toggleTheme={onToggleTheme}
            handleCheckForUpdates={updates.handleCheckForUpdates}
            setMainScrollEnabled={ui.setMainScrollEnabled}
            handleLogout={onLogout}
            setEmployee={(emp: any) => onUpdateEmployee?.(emp)}
            saveCachedUser={async () => {}}
            activeModule={activeModule}
            onSelectModule={onSelectModule}
          />
        </KeyboardAvoidingView>

        {/* Collapsible Floating Header (Unified StatusBar + Header seamless Coinova gradient) */}
        <Animated.View
          key={isHomeTab ? 'eshraf-home-hdr' : `eshraf-sub-hdr-${currentTab}`}
          style={[
            styles.headerAnimated,
            {
              top: 0,
              height: topInset + HOME_HEADER_HEIGHT,
              paddingTop: topInset,
              backgroundColor: 'transparent',
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
          <Animated.View style={{ flex: 1, opacity: headerContentOpacity }}>
            {isHomeTab ? (
              <HomeHeader
                employee={employee}
                empPhotoUrl={empPhotoUrl}
                colors={colors}
                isRTL={effectiveIsRTL}
                lang={activeLang}
                onPressProfile={() => setCurrentTab('profile')}
                onPressQuickMenu={() => DeviceEventEmitter.emit('AAMS_OPEN_SUPERVISOR_MENU')}
                onPressQr={() => setCurrentTab('qr-transfer')}
              />
            ) : (
              <SubPageHeader
                currentTab={currentTab}
                colors={colors}
                isRTL={effectiveIsRTL}
                onBack={() => setCurrentTab('home')}
                activeSession={activeSession}
                lang={activeLang}
                t={effectiveT}
                onOpenOrdersDatePicker={() => ui.setOrdersDatePickerOpen(true)}
                onOpenOrdersSearchPicker={() => ui.setOrdersSearchPickerOpen(true)}
              />
            )}
          </Animated.View>
        </Animated.View>

        <AppModalsContainer
          showQrModal={ui.showQrModal}
          setShowQrModal={ui.setShowQrModal}
          showLangModal={ui.showLangModal}
          setShowLangModal={ui.setShowLangModal}
          lang={activeLang}
          onSelectLang={async (newLang) => {
            setActiveLang(newLang);
            await saveStoredLanguage(newLang);
            ui.setShowLangModal(false);
          }}
          previewPhoto={ui.previewPhoto}
          setPreviewPhoto={ui.setPreviewPhoto}
          alertConfig={ui.alertConfig}
          setAlertConfig={ui.setAlertConfig}
          oilChangeModalState={ui.oilChangeModalState}
          setOilChangeModalState={ui.setOilChangeModalState}
          showPlateScannerModal={ui.showPlateScannerModal}
          onClosePlateScanner={shiftActions.handleClosePlateScanner}
          onScannedPlate={shiftActions.handleProcessPlateScan}
          isScanningPlate={shift.isScanningPlate}
          showReportModal={ui.showReportModal}
          setShowReportModal={ui.setShowReportModal}
          onSelectReportAction={(action) => {
            ui.setShowReportModal(false);
            if (action === 'supervisor-report-create') {
              ui.setReportInitialMode('create');
              setCurrentTab('supervisor-report');
            } else if (action === 'supervisor-reports-list') {
              ui.setReportInitialMode('list');
              setCurrentTab('supervisor-report');
            } else if (action === 'advance-create') {
              ui.setAdvanceInitialMode('create');
              setCurrentTab('advance-request');
            } else {
              ui.setAdvanceInitialMode('list');
              setCurrentTab('advance-request');
            }
          }}
          showOperationVideoModal={ui.showOperationVideoModal}
          setShowOperationVideoModal={ui.setShowOperationVideoModal}
          branchDelegates={derived.branchScopedDelegates}
          pendingSessions={supervisorSync.pendingSessions}
          onRefreshSupervisorData={() => supervisorSync.fetchSupervisorData(false, true, effectiveBranchId)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={effectiveIsRTL}
          t={effectiveT}
          employee={employee}
        />

        <AppUpdateBottomSheet
          visible={updates.updateModalVisible}
          state={updates.updateState}
          errorMessage={updates.updateError}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={effectiveIsRTL}
          onApplyUpdate={updates.handleApplyUpdate}
          onCheckAgain={() => updates.handleCheckForUpdates(true)}
          onClose={() => updates.setUpdateModalVisible(false)}
        />

        {showNfcModal && (
          <ModuleErrorBoundary moduleName="مفتاح الدباب NFC" fallback={null}>
            <NfcBikeKeyModal
              visible={showNfcModal}
              initialTagUid={autoScannedUid}
              onClose={() => {
                setShowNfcModal(false);
                setAutoScannedUid(null);
              }}
              employees={derived.branchScopedDelegates.map((d) => ({
                id: String(d.id),
                name: d.name,
                employee_number: d.employee_number,
                key_number: (d as any).key_number,
                motorcycle_number: d.motorcycle_number,
                application_type: d.application_type,
                application_id: d.application_id,
                assigned_apps: d.assigned_apps,
              }))}
              onSaved={(_bike, synced) => {
                if (synced) {
                  void supervisorSync.fetchSupervisorData(false, true, effectiveBranchId);
                }
              }}
              currentEmployee={employee ? { id: String(employee.id), name: employee.name } : null}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={effectiveIsRTL}
              lang={activeLang}
            />
          </ModuleErrorBoundary>
        )}
      </View>
    </ModuleErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerAnimated: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 30,
    elevation: 0,
  },
});
