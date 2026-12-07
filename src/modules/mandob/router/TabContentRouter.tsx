import React from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  RefreshControl,
  Platform,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import {
  EmployeeProfile,
  WorkSession,
  PreviewPhotoData,
  TabType,
  Language,
  ThemeColors,
} from '../../../types/delegate';
import { DelegateViolation } from '../../../services/api';
import { HomeScreen } from '../screens/home/Home';
import { ShiftScreen } from '../features/shift';
import { SwapVehicleScreen } from '../features/shift/components/SwapVehicleWizardModal';
import { HistoryScreen, getCurrentMonthInfo } from '../screens/history/History';
import { HistoryPastMonthSalaryBar } from '../screens/history/HistoryPastMonthSalaryBar';
import { ViolationsScreen } from '../screens/violations/Violations';
import { ComplaintsScreen } from '../screens/complaints/ComplaintsScreen';
import { AdvancesScreen } from '../screens/advances/AdvancesScreen';
import { EmployeeAdvanceItem } from '../screens/advances/advanceTypes';
import { ProfileScreen } from '../../../screens/profile/Profile';
import { OilChangeScreen } from '../screens/fleet/OilChange';
import { SelectBikeScreen } from '../screens/fleet/SelectBike';
import { SelectBikeSearchModal } from '../../../components/modals/fleet/select-bike/Search';
import { SelectBikeManualModal } from '../../../components/modals/fleet/select-bike/Manual';
import { ModuleErrorBoundary } from '../../../components/error-boundaries/ModuleErrorBoundary';
import { HOME_HEADER_HEIGHT } from '../../../hooks/app/useCollapsibleHomeHeader';
import { PerAppTargetSummary } from '../../../utils/assignedAppsHelper';

interface DelegateTabContentRouterProps {
  currentTab: TabType;
  setCurrentTab: (tab: TabType) => void;
  employee: EmployeeProfile;
  empPhotoUrl: string | null;
  activeSession: WorkSession | null;
  isSessionSyncing: boolean;
  historySessions: WorkSession[];
  selectedHistorySession: WorkSession | null;
  setSelectedHistorySession: (session: WorkSession | null) => void;
  loadingHistory: boolean;
  selectedHistoryMonthKey: string | null;
  setSelectedHistoryMonthKey: (key: string | null) => void;
  setSelectedHistoryMonthLabel: (label: string | null) => void;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
  checkSession: (showLoading?: boolean) => Promise<void>;
  fetchHistory: (employeeId: string, showSpinner?: boolean) => Promise<void>;
  fetchViolations: (employeeId: string) => void;
  violations: DelegateViolation[];
  violationsLoading: boolean;
  totalViolationsAmount: number;
  deductedViolationsAmount: number;
  advances?: EmployeeAdvanceItem[];
  monthlyLimit?: number; usedThisMonth?: number; remainingThisMonth?: number; internetUsedThisMonth?: boolean;
  advancesLoading?: boolean; fetchAdvances?: () => void;
  monthlyTarget: number;
  totalApprovedOrdersCount: number;
  totalPendingOrdersCount: number;
  isTargetAchieved: boolean;
  expectedSalary: number;
  targetProgressPct: number;
  remainingOrdersToTarget: number;
  perAppTargets?: PerAppTargetSummary[];
  calculatedDistance: number;
  enteredMotorcycle: string;
  setEnteredMotorcycle: (val: string) => void;
  startKm: string;
  setStartKm: (val: string) => void;
  autoKmFetched: boolean;
  isOdometerBroken: boolean;
  startKmImage: string | null;
  startPlateImage: string | null;
  isPlateConfirmed: boolean;
  setIsPlateConfirmed: (val: boolean) => void;
  startNotes: string;
  setStartNotes: (val: string) => void;
  endKm: string;
  setEndKm: (val: string) => void;
  endKmImage: string | null;
  ordersCount: string;
  setOrdersCount: (val: string) => void;
  appOrders?: Record<string, string>;
  setAppOrders?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  fuelCost: string;
  setFuelCost: (val: string) => void;
  endNotes: string;
  setEndNotes: (val: string) => void;
  submitting: boolean;
  isScanningPlate: boolean;
  takeOdometerPhoto: (type: 'start' | 'end') => Promise<void>;
  handleScanPlate: () => void;
  handleStartShift: () => Promise<void>;
  handleEndShift: () => Promise<void>;
  handleCheckEndKmDistance: (val?: string) => void;
  handleNavigateToTab: (tab: TabType) => void;
  handleStartShiftClick: () => void;
  handleRecheckOil: () => Promise<boolean | void>;
  activeBikeRegistrationImage: string | null;
  needsOilChange: boolean;
  setOilChangeModalState: React.Dispatch<
    React.SetStateAction<{ visible: boolean; bikeNumber: string }>
  >;
  setShowPlateScannerModal: (visible: boolean) => void;
  setShowTargetCelebrationModal: (visible: boolean) => void;
  setShowQrModal: (visible: boolean) => void;
  setShowLangModal: (visible: boolean) => void;
  toggleTheme: () => Promise<void>;
  handleCheckForUpdates: (manual?: boolean) => void;
  setMainScrollEnabled: (enabled: boolean) => void;
  handleLogout: () => void;
  setPreviewPhoto: (photo: PreviewPhotoData | null) => void;
  onUpdateEmployee: (updated: EmployeeProfile) => Promise<void>;
  mainScrollRef: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  mainScrollEnabled: boolean;
  handleHomeScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  topInset: number;
  keyboardOffset: number;
  formatTimeStr: (iso?: string) => string;
  formatDateStr: (iso?: string) => string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
  t: any;
  activeModule?: 'mandob' | 'supervisor' | 'edara';
  onSelectModule?: (mod: 'mandob' | 'supervisor' | 'edara') => void;
}

export const DelegateTabContentRouter: React.FC<DelegateTabContentRouterProps> = React.memo(({
  currentTab,
  setCurrentTab,
  employee,
  empPhotoUrl,
  activeSession,
  isSessionSyncing,
  historySessions,
  selectedHistorySession,
  setSelectedHistorySession,
  loadingHistory,
  selectedHistoryMonthKey,
  setSelectedHistoryMonthKey,
  setSelectedHistoryMonthLabel,
  refreshing,
  onRefresh,
  checkSession,
  fetchHistory,
  fetchViolations,
  violations,
  violationsLoading,
  totalViolationsAmount,
  deductedViolationsAmount,
  advances = [], monthlyLimit = 300, usedThisMonth = 0, remainingThisMonth = 300, internetUsedThisMonth = false,
  advancesLoading = false, fetchAdvances,
  monthlyTarget,
  totalApprovedOrdersCount,
  totalPendingOrdersCount,
  isTargetAchieved,
  expectedSalary,
  targetProgressPct, remainingOrdersToTarget, perAppTargets, calculatedDistance,
  enteredMotorcycle, setEnteredMotorcycle, startKm, setStartKm,
  autoKmFetched, isOdometerBroken, startKmImage, startPlateImage,
  isPlateConfirmed, setIsPlateConfirmed, startNotes, setStartNotes,
  endKm, setEndKm, endKmImage, ordersCount, setOrdersCount, appOrders, setAppOrders,
  fuelCost, setFuelCost, endNotes, setEndNotes,
  submitting,
  isScanningPlate,
  takeOdometerPhoto,
  handleScanPlate,
  handleStartShift,
  handleEndShift,
  handleCheckEndKmDistance,
  handleNavigateToTab,
  handleStartShiftClick,
  handleRecheckOil,
  activeBikeRegistrationImage,
  needsOilChange,
  setOilChangeModalState,
  setShowPlateScannerModal,
  setShowTargetCelebrationModal,
  setShowQrModal,
  setShowLangModal,
  toggleTheme,
  handleCheckForUpdates,
  setMainScrollEnabled,
  handleLogout,
  setPreviewPhoto,
  onUpdateEmployee,
  mainScrollRef,
  mainScrollEnabled,
  handleHomeScroll,
  topInset,
  keyboardOffset,
  formatTimeStr,
  formatDateStr,
  colors,
  isDarkMode,
  isRTL,
  lang,
  t,
  activeModule,
  onSelectModule,
}) => {
  const floatingTopOffset = topInset + HOME_HEADER_HEIGHT;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {currentTab === 'swap-vehicle' && activeSession ? (
        <ModuleErrorBoundary moduleName="تغيير الدباب" colors={colors}>
          <SwapVehicleScreen
            activeSession={activeSession}
            employeeId={employee?.id || String(activeSession?.employee_id || '')}
            topOffset={floatingTopOffset}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            t={t}
            onSwapped={() => {
              setEndKm('');
              void checkSession(false);
              setCurrentTab('shift');
            }}
            onClose={() => setCurrentTab('shift')}
          />
        </ModuleErrorBoundary>
      ) : currentTab === 'select-bike' ? (
        <ModuleErrorBoundary moduleName="اختيار دباب آخر" colors={colors}>
          <SelectBikeScreen
            onOpenCameraScanner={() => setShowPlateScannerModal(true)}
            onOpenSearchPage={() => setCurrentTab('select-bike-search')}
            onOpenManualPage={() => setCurrentTab('select-bike-manual')}
            topOffset={floatingTopOffset}
            colors={colors}
            isDarkMode={isDarkMode}
            lang={lang}
          />
        </ModuleErrorBoundary>
      ) : currentTab === 'select-bike-search' ? (
        <ModuleErrorBoundary moduleName="بحث بالرقم" colors={colors}>
          <SelectBikeSearchModal
            onSelectPlate={(entry) => {
              setEnteredMotorcycle(`${entry.enDigits} ${entry.enLetters}`);
              setIsPlateConfirmed(true);
              setCurrentTab('shift');
            }}
            topOffset={floatingTopOffset}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
          />
        </ModuleErrorBoundary>
      ) : currentTab === 'select-bike-manual' ? (
        <ModuleErrorBoundary moduleName="إدخال يدوي" colors={colors}>
          <SelectBikeManualModal
            onSelectPlate={(entry) => {
              setEnteredMotorcycle(`${entry.enDigits} ${entry.enLetters}`);
              setIsPlateConfirmed(true);
              setCurrentTab('shift');
            }}
            topOffset={floatingTopOffset}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
          />
        </ModuleErrorBoundary>
      ) : currentTab === 'complaints' ? (
        <ModuleErrorBoundary moduleName="الشكاوى" colors={colors}>
          <ComplaintsScreen employee={employee} topOffset={floatingTopOffset} keyboardOffset={keyboardOffset} onScroll={handleHomeScroll} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} lang={lang} />
        </ModuleErrorBoundary>
      ) : currentTab === 'advances' ? (
        <ModuleErrorBoundary moduleName="السلف المالية" colors={colors}>
          <AdvancesScreen employee={employee} advances={advances} monthlyLimit={monthlyLimit} usedThisMonth={usedThisMonth} remainingThisMonth={remainingThisMonth} internetUsedThisMonth={internetUsedThisMonth} expectedSalary={expectedSalary} loading={advancesLoading} onRefresh={() => fetchAdvances?.()} topOffset={floatingTopOffset} onScroll={handleHomeScroll} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} lang={lang} />
        </ModuleErrorBoundary>
      ) : currentTab === 'violations' || currentTab === 'violation-detail' || currentTab === 'penalty-detail' ? (
        <ModuleErrorBoundary moduleName="المخالفات والجزاءات" colors={colors} onReset={() => { if (employee?.id) fetchViolations(employee.id); }}>
          <ViolationsScreen
            employee={employee} violations={violations} loading={violationsLoading}
            totalAmount={totalViolationsAmount} deductedAmount={deductedViolationsAmount}
            isDetailMode={currentTab === 'violation-detail' || currentTab === 'penalty-detail'}
            onOpenDetail={(isPen) => setCurrentTab(isPen ? 'penalty-detail' : 'violation-detail')}
            onRefresh={() => { if (employee?.id) fetchViolations(employee.id); }}
            onScroll={handleHomeScroll}
            topOffset={floatingTopOffset}
            colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} t={t} lang={lang}
          />
        </ModuleErrorBoundary>
      ) : (
        <ScrollView
          ref={mainScrollRef}
          scrollEnabled={mainScrollEnabled}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          onScroll={handleHomeScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.mainScrollContent,
            {
              paddingTop: floatingTopOffset,
              paddingBottom:
                currentTab === 'history' &&
                Boolean(selectedHistoryMonthKey) &&
                selectedHistoryMonthKey !== getCurrentMonthInfo(lang).key
                  ? 96
                  : keyboardOffset > 0
                    ? keyboardOffset + 48
                    : 15,
            },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressViewOffset={floatingTopOffset + 12}
            />
          }
        >
          {currentTab === 'home' && (
            <ModuleErrorBoundary moduleName="الرئيسية" colors={colors} onReset={onRefresh}>
              <HomeScreen
                employee={employee}
                refreshing={refreshing}
                activeSession={activeSession}
                isSessionSyncing={isSessionSyncing}
                isHomeLoading={
                  (isSessionSyncing && !activeSession && historySessions.length === 0) ||
                  loadingHistory ||
                  (violationsLoading && violations.length === 0) ||
                  Boolean(advancesLoading && (!advances || advances.length === 0))
                }
                historySessions={historySessions}
                totalApprovedOrdersCount={totalApprovedOrdersCount}
                pendingOrdersCount={totalPendingOrdersCount}
                monthlyTarget={monthlyTarget}
                isTargetAchieved={isTargetAchieved}
                expectedSalary={expectedSalary}
                targetProgressPct={targetProgressPct}
                remainingOrdersToTarget={remainingOrdersToTarget}
                perAppTargets={perAppTargets}
                setParentScrollEnabled={setMainScrollEnabled}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                t={t}
                lang={lang}
                violations={violations}
                totalViolationsAmount={totalViolationsAmount}
                deductedViolationsAmount={deductedViolationsAmount}
                advances={advances}
                onNavigateToTab={handleNavigateToTab}
                onStartShiftClick={handleStartShiftClick}
                onShowCelebration={() => setShowTargetCelebrationModal(true)}
              />
            </ModuleErrorBoundary>
          )}

          {currentTab === 'shift' && (
            <ModuleErrorBoundary moduleName="إدارة الشفت" colors={colors} onReset={() => checkSession(false)}>
              <ShiftScreen
                employee={employee}
                activeSession={activeSession}
                isSessionSyncing={isSessionSyncing}
                enteredMotorcycle={enteredMotorcycle}
                setEnteredMotorcycle={setEnteredMotorcycle}
                startKm={startKm}
                setStartKm={setStartKm}
                autoKmFetched={autoKmFetched}
                isOdometerBroken={isOdometerBroken}
                startKmImage={startKmImage}
                startPlateImage={startPlateImage}
                isPlateConfirmed={isPlateConfirmed}
                setIsPlateConfirmed={setIsPlateConfirmed}
                startNotes={startNotes}
                setStartNotes={setStartNotes}
                endKm={endKm}
                setEndKm={setEndKm}
                endKmImage={endKmImage}
                ordersCount={ordersCount}
                setOrdersCount={setOrdersCount}
                appOrders={appOrders}
                setAppOrders={setAppOrders}
                fuelCost={fuelCost}
                setFuelCost={setFuelCost}
                endNotes={endNotes}
                setEndNotes={setEndNotes}
                totalApprovedOrdersCount={totalApprovedOrdersCount}
                monthlyTarget={monthlyTarget}
                calculatedDistance={calculatedDistance}
                onScrollToInput={(y) => {
                  if (y < 0) {
                    setTimeout(() => (mainScrollRef.current as any)?.scrollToEnd?.({ animated: true }), 140);
                    setTimeout(() => (mainScrollRef.current as any)?.scrollToEnd?.({ animated: true }), 360);
                  } else { mainScrollRef.current?.scrollTo({ y, animated: true }); }
                }}
                submitting={submitting}
                onTakeOdometerPhoto={takeOdometerPhoto}
                onScanPlate={handleScanPlate}
                isScanningPlate={isScanningPlate}
                onStartShift={handleStartShift}
                onEndShift={handleEndShift}
                onOpenSwapVehicle={() => setCurrentTab('swap-vehicle')}
                onVehicleSwapped={() => {
                  void checkSession(false);
                }}
                onCheckHighDistance={handleCheckEndKmDistance}
                activeBikeRegistrationImage={activeBikeRegistrationImage}
                needsOilChange={needsOilChange}
                onOpenOilChangeModal={() =>
                  setOilChangeModalState({
                    visible: true,
                    bikeNumber: enteredMotorcycle,
                  })
                }
                onPreviewPhoto={setPreviewPhoto}
                formatTimeStr={formatTimeStr}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                t={t}
                lang={lang}
              />
            </ModuleErrorBoundary>
          )}

          {currentTab === 'history' && (
            <ModuleErrorBoundary moduleName="سجل الشفتات" colors={colors} onReset={() => { if (employee?.id) fetchHistory(employee.id); }}>
              <HistoryScreen
                historySessions={historySessions} employee={employee} loading={loadingHistory}
                selectedSession={selectedHistorySession} onSelectSession={setSelectedHistorySession}
                selectedMonthKey={selectedHistoryMonthKey}
                onSelectMonthKey={(key, label) => { setSelectedHistoryMonthKey(key); setSelectedHistoryMonthLabel(label); }}
                onPreviewPhoto={setPreviewPhoto} formatDateStr={formatDateStr} formatTimeStr={formatTimeStr}
                colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} t={t} lang={lang} monthlyTarget={monthlyTarget}
              />
            </ModuleErrorBoundary>
          )}

          {currentTab === 'profile' && (
            <ModuleErrorBoundary moduleName="الملف الشخصي" colors={colors} onReset={() => checkSession(false)}>
              <ProfileScreen
                employee={employee} activeSession={activeSession}
                activeBikeRegistrationImage={activeBikeRegistrationImage} empPhotoUrl={empPhotoUrl} lang={lang}
                onOpenQrModal={() => setShowQrModal(true)} onOpenLangModal={() => setShowLangModal(true)}
                onToggleTheme={toggleTheme} onCheckForUpdates={() => handleCheckForUpdates(true)}
                setParentScrollEnabled={setMainScrollEnabled}
                onLogout={handleLogout} onPreviewPhoto={setPreviewPhoto} onUpdateEmployee={onUpdateEmployee}
                activeModule={activeModule} onSelectModule={onSelectModule}
                colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} t={t}
              />
            </ModuleErrorBoundary>
          )}

          {currentTab === 'oil-change' && (
            <ModuleErrorBoundary moduleName="صفحة تغيير الزيت" colors={colors} onReset={handleRecheckOil}>
              <OilChangeScreen
                motorcycleNumber={enteredMotorcycle} distanceSinceOil={Number(startKm) || 0}
                colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} lang={lang} t={t}
                onRecheck={handleRecheckOil} onScanAnother={() => setShowPlateScannerModal(true)}
                onBackToHome={() => setCurrentTab('home')}
              />
            </ModuleErrorBoundary>
          )}
        </ScrollView>
      )}
      {currentTab === 'history' && Boolean(selectedHistoryMonthKey) && (
        <HistoryPastMonthSalaryBar
          selectedMonthKey={selectedHistoryMonthKey} historySessions={historySessions}
          employee={employee} violations={violations} advances={advances}
          colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} lang={lang}
        />
      )}
    </KeyboardAvoidingView>
  );
});

const styles = StyleSheet.create({
  mainScrollContent: {
    flexGrow: 1,
    paddingBottom: 15,
  },
});
