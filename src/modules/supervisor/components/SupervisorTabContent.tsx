import React from 'react';
import { View, ScrollView, RefreshControl } from 'react-native';
import { ModuleErrorBoundary } from '../../../components/error-boundaries/ModuleErrorBoundary';
import { DashboardScreen } from '../screens/dashboard/Dashboard';
import { ViolationsScreen } from '../../../screens/violations/Violations';
import { FieldScreen } from '../screens/field/Field';
import { ApprovalsScreen } from '../screens/approvals/Approvals';
import { DelegateQrTransferScreen } from '../screens/employees/QrTransfer';
import { AbsencesScreen } from '../screens/operations/Absences';
import { AdvanceDisbursementScreen } from '../screens/advances/Disbursement';
import { ShiftScreen } from '../../../features/shift';
import { ProfileScreen } from '../../../screens/profile/Profile';
import { SupervisorOpsAndHrTabs } from './SupervisorOpsAndHrTabs';
import { SupervisorTabContentProps } from './supervisorTabContentTypes';
import { DelegateWithStatus } from '../services/supervisorApi';
import { isInCurrentOperationalDay } from '../../../utils/dateUtils';

export type { SupervisorTabContentProps } from './supervisorTabContentTypes';

const OPS_HR_TABS = new Set([
  'operations',
  'oil-change',
  'fleet-oil',
  'add-vehicle',
  'accident-report',
  'supervisor-report',
  'advance-request',
  'employees',
  'notifications',
  'orders-review',
  'history', 'identifiers', 'quick-shift',
]);

export const SupervisorTabContent: React.FC<SupervisorTabContentProps> = React.memo((props) => {
  const {
    currentTab,
    colors,
    isDarkMode,
    isRTL,
    topInset,
    homeHeaderHeight,
    employee,
    dashboardScrollRef,
    branchStats,
    branchScopedWorkingDelegates,
    branchScopedDelegates,
    pendingSessions,
    vehicles,
    todayApprovedOrdersCount,
    todayApprovedDistance,
    todayApprovedFuel,
    isInitialSupervisorLoading,
    loadingSupervisorData,
    fetchSupervisorData,
    handleHomeScroll,
    setCurrentTab,
    handleNavigateToTab,
    setShowReportModal,
    setReportInitialMode,
    setAdvanceInitialMode,
    setShowOperationVideoModal,
    openOhdaApp,
    hasCustodyPermission,
    violations,
    violationsLoading,
    totalViolationsAmount,
    deductedViolationsAmount,
    fetchViolations,
    t,
    lang,
    branchSessions,
    handleOverrideSuccess,
    pendingAdvances,
    pendingMaintenance,
    loadingApprovalsOnly,
    refreshApprovalsOnly,
    setPreviewPhoto,
    targetApprovalSessionId,
    targetApprovalEmployeeId,
    setTargetApprovalSessionId,
    setTargetApprovalEmployeeId,
    setPendingSessions,
    setPendingAdvances,
    setPendingMaintenance,
    mainScrollRef,
    mainScrollEnabled,
    keyboardOffset,
    refreshing,
    onRefresh,
    checkSession,
    activeSession,
    enteredMotorcycle,
    setEnteredMotorcycle,
    startKm,
    setStartKm,
    autoKmFetched,
    isOdometerBroken,
    startKmImage,
    startPlateImage,
    isPlateConfirmed,
    setIsPlateConfirmed,
    startNotes,
    setStartNotes,
    endKm,
    setEndKm,
    endKmImage,
    ordersCount,
    setOrdersCount,
    fuelCost,
    setFuelCost,
    endNotes,
    setEndNotes,
    calculatedDistance,
    elapsedTime,
    submitting,
    takeOdometerPhoto,
    handleScanPlate,
    isScanningPlate,
    handleStartShift,
    handleEndShift,
    activeBikeRegistrationImage,
    needsOilChange,
    setOilChangeModalState,
    empPhotoUrl,
    setShowQrModal,
    setShowLangModal,
    toggleTheme,
    handleCheckForUpdates,
    setShowDiagnosticsModal,
    setMainScrollEnabled,
    handleLogout,
    setEmployee,
    saveCachedUser,
    formatTimeStr,
    activeModule,
    onSelectModule,
  } = props;

  return (
    <>
      <View
        style={{
          flex: 1,
          backgroundColor: 'transparent',
          display: currentTab === 'dashboard' || currentTab === 'home' ? 'flex' : 'none',
        }}
      >
        <ModuleErrorBoundary
          moduleName="لوحة المؤشرات"
          colors={colors}
          onReset={() => fetchSupervisorData(false, true)}
        >
          <DashboardScreen
            scrollRef={dashboardScrollRef}
            adminName={employee?.name || 'المشرف'}
            branchName={employee?.branch_name || 'فرع الإشراف'}
            stats={branchStats}
            workingDelegates={branchScopedWorkingDelegates}
            allDelegates={branchScopedDelegates}
            pendingSessions={pendingSessions}
            branchSessions={branchSessions}
            vehicles={vehicles}
            approvedOrdersCount={todayApprovedOrdersCount}
            approvedKmCount={todayApprovedDistance}
            approvedFuelCount={todayApprovedFuel}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            loading={isInitialSupervisorLoading}
            onNavigateToTab={(tab) => {
              if (tab === 'dashboard') {
                setCurrentTab('home');
              } else {
                handleNavigateToTab(tab);
              }
            }}
            onOpenOverrideModal={() => setCurrentTab('field')}
            onOpenReportModal={(prefMode) => {
              if (prefMode === 'create') {
                setReportInitialMode('create');
                setAdvanceInitialMode('create');
              } else {
                setReportInitialMode('list');
                setAdvanceInitialMode('list');
              }
              setShowReportModal(true);
            }}
            onOpenOperationVideosModal={() => setShowOperationVideoModal(true)}
            onOpenOhdaApp={openOhdaApp}
            hasCustody={hasCustodyPermission(employee)}
            onRefresh={onRefresh}
            refreshing={refreshing}
            contentContainerStyle={{
              paddingTop: topInset + homeHeaderHeight + 18,
              paddingBottom: 15,
            }}
            onScroll={handleHomeScroll}
            scrollEventThrottle={16}
            progressViewOffset={topInset + homeHeaderHeight + 16}
          />
        </ModuleErrorBoundary>
      </View>

      {currentTab === 'dashboard' || currentTab === 'home' ? null : currentTab === 'violations' ? (
        <ModuleErrorBoundary
          moduleName="المخالفات والجزاءات"
          colors={colors}
          onReset={() => {
            if (employee?.id) fetchViolations(employee.id);
          }}
        >
          <ViolationsScreen
            violations={violations}
            loading={violationsLoading}
            totalAmount={totalViolationsAmount}
            deductedAmount={deductedViolationsAmount}
            onRefresh={() => {
              if (employee?.id) fetchViolations(employee.id);
            }}
            onScroll={handleHomeScroll}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
            lang={lang}
          />
        </ModuleErrorBoundary>
      ) : currentTab === 'field' ? (
        <View style={{ flex: 1, backgroundColor: 'transparent' }}>
          <ModuleErrorBoundary
            moduleName="إدارة الميدان"
            colors={colors}
            onReset={() => fetchSupervisorData(false, true)}
          >
            <FieldScreen
              delegates={(() => {
                const mergedSessions = [...pendingSessions, ...branchSessions];
                const seenSessionIds = new Set<string>();
                const completedTodayByEmp = new Map<string, (typeof mergedSessions)[0]>();

                mergedSessions.forEach((s) => {
                  const sid = String(s.id);
                  if (seenSessionIds.has(sid)) return;
                  seenSessionIds.add(sid);
                  if (s.status !== 'COMPLETED') return;
                  if (!isInCurrentOperationalDay(s.start_time, s.end_time)) return;
                  const empKey = String(s.employee_id || '');
                  if (!empKey) return;
                  const prev = completedTodayByEmp.get(empKey);
                  const curTime = new Date(s.end_time || s.start_time || 0).getTime();
                  const prevTime = prev ? new Date(prev.end_time || prev.start_time || 0).getTime() : -1;
                  if (!prev || curTime > prevTime) {
                    completedTodayByEmp.set(empKey, s);
                  }
                });

                const mappedDelegates = branchScopedDelegates.map((d) => {
                  const workingInfo = branchScopedWorkingDelegates.find((w) => w.id === d.id);
                  const activeSess = branchSessions.find(
                    (s) => s.employee_id === d.id && (s.status === 'ACTIVE' || !s.end_time)
                  );
                  const isWorking = Boolean(
                    workingInfo &&
                      (workingInfo.active_session_id ||
                        workingInfo.shift_start_time ||
                        workingInfo.active_session)
                  );
                  const shiftStartTime =
                    activeSess?.start_time || workingInfo?.shift_start_time || d.shift_start_time;
                  const startKmVal =
                    activeSess?.start_km !== undefined && activeSess?.start_km !== null
                      ? Number(activeSess.start_km)
                      : workingInfo?.start_km !== undefined && workingInfo?.start_km !== null
                      ? Number(workingInfo.start_km)
                      : d.start_km;
                  const activeBike =
                    activeSess?.motorcycle_number ||
                    workingInfo?.active_motorcycle ||
                    d.active_motorcycle ||
                    d.motorcycle_number;
                  const lastTodaySess = completedTodayByEmp.get(String(d.id)) || null;

                  return {
                    ...d,
                    ...(workingInfo || {}),
                    is_working: isWorking,
                    shift_start_time: shiftStartTime,
                    start_km: startKmVal,
                    active_motorcycle: activeBike,
                    finished_today: Boolean(lastTodaySess),
                    last_today_session: lastTodaySess,
                  };
                });

                const knownEmpIds = new Set(mappedDelegates.map((d) => String(d.id)));
                completedTodayByEmp.forEach((sess, empKey) => {
                  if (knownEmpIds.has(empKey)) return;
                  mappedDelegates.push({
                    id: empKey,
                    name: sess.employee_name || 'مندوب',
                    phone: '',
                    national_id: '',
                    job_role: 'DRIVER',
                    key_number: sess.key_number,
                    motorcycle_number: sess.motorcycle_number,
                    active_motorcycle: sess.motorcycle_number,
                    application_id: sess.application_id,
                    application_type: sess.application_type,
                    is_working: false,
                    finished_today: true,
                    last_today_session: sess,
                  } as DelegateWithStatus);
                });

                return mappedDelegates;
              })()}
              loading={loadingSupervisorData}
              onRefresh={() => fetchSupervisorData(false, true)}
              onScroll={handleHomeScroll}
              colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} vehicles={vehicles}
              onOverrideSuccess={handleOverrideSuccess}
            />
          </ModuleErrorBoundary>
        </View>
      ) : currentTab === 'approvals' ? (
        <View style={{ flex: 1, backgroundColor: 'transparent' }}>
          <ModuleErrorBoundary
            moduleName="مركز الموافقات"
            colors={colors}
            onReset={() => fetchSupervisorData(false, true)}
          >
            <ApprovalsScreen
              pendingSessions={pendingSessions}
              pendingAdvances={pendingAdvances}
              pendingMaintenance={pendingMaintenance}
              employees={branchScopedDelegates}
              loading={loadingApprovalsOnly}
              onRefresh={refreshApprovalsOnly}
              onScroll={handleHomeScroll}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              onPreviewPhoto={setPreviewPhoto}
              targetSessionId={targetApprovalSessionId}
              targetEmployeeId={targetApprovalEmployeeId}
              onClearTargetSession={() => {
                setTargetApprovalSessionId(null);
                setTargetApprovalEmployeeId(null);
              }}
              onSessionApproved={(sessionId) => {
                setPendingSessions((prev: any[]) => prev.filter((s) => s.id !== sessionId));
              }}
              onAdvanceDecision={(advId) => {
                setPendingAdvances((prev: any[]) => prev.filter((a) => a.id !== advId));
              }}
              onMaintenanceDecision={(maintId) => {
                setPendingMaintenance((prev: any[]) => prev.filter((m) => m.id !== maintId));
              }}
            />
          </ModuleErrorBoundary>
        </View>
      ) : currentTab === 'absences' ? (
        <ModuleErrorBoundary moduleName="الغيابات" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <AbsencesScreen delegates={branchScopedDelegates} branchSessions={branchSessions} branchId={employee?.branch_id} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} onRefresh={() => fetchSupervisorData(false, true)} onScroll={handleHomeScroll} />
        </ModuleErrorBoundary>
      ) : currentTab === 'advances-disbursement' ? (
        <ModuleErrorBoundary moduleName="صرف السلف" colors={colors}>
          <AdvanceDisbursementScreen colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} onScroll={handleHomeScroll} />
        </ModuleErrorBoundary>
      ) : currentTab === 'qr-transfer' ? (
        <ModuleErrorBoundary moduleName="تجهيز ونقل بيانات المندوب" colors={colors}>
          <DelegateQrTransferScreen
            branchDelegates={branchScopedDelegates}
            branchId={employee?.branch_id}
            onEmployeeUpdated={() => fetchSupervisorData(false, true)}
            onDone={() => setCurrentTab('home')}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      ) : OPS_HR_TABS.has(currentTab) ? (
        <SupervisorOpsAndHrTabs {...props} />
      ) : (
        <ScrollView
          ref={mainScrollRef}
          scrollEnabled={mainScrollEnabled}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScroll={handleHomeScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: homeHeaderHeight + 12,
            paddingBottom: 15 + (keyboardOffset > 0 ? keyboardOffset + 15 : 0),
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressViewOffset={homeHeaderHeight + 16}
            />
          }
        >
          {currentTab === 'shift' && (
            <ModuleErrorBoundary
              moduleName="إدارة الشفت"
              colors={colors}
              onReset={() => checkSession(false)}
            >
              <ShiftScreen
                employee={employee}
                activeSession={activeSession}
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
                fuelCost={fuelCost}
                setFuelCost={setFuelCost}
                endNotes={endNotes}
                setEndNotes={setEndNotes}
                calculatedDistance={calculatedDistance}
                elapsedTime={elapsedTime}
                onScrollToInput={(y) => mainScrollRef.current?.scrollTo({ y, animated: true })}
                submitting={submitting}
                onTakeOdometerPhoto={takeOdometerPhoto}
                onScanPlate={handleScanPlate}
                isScanningPlate={isScanningPlate}
                onStartShift={handleStartShift}
                onEndShift={handleEndShift}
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

          {currentTab === 'profile' && (
            <ModuleErrorBoundary moduleName="الملف الشخصي" colors={colors} onReset={() => checkSession(false)}>
              <ProfileScreen
                employee={employee}
                activeSession={activeSession}
                activeBikeRegistrationImage={activeBikeRegistrationImage}
                empPhotoUrl={empPhotoUrl}
                lang={lang}
                onOpenQrModal={() => setShowQrModal(true)}
                onOpenLangModal={() => setShowLangModal(true)}
                onToggleTheme={toggleTheme}
                onCheckForUpdates={() => handleCheckForUpdates(true)}
                onOpenDiagnostics={() => setShowDiagnosticsModal(true)}
                setParentScrollEnabled={setMainScrollEnabled}
                onLogout={handleLogout}
                onPreviewPhoto={setPreviewPhoto}
                onUpdateEmployee={async (updated) => {
                  setEmployee(updated);
                  await saveCachedUser(updated);
                }}
                activeModule={activeModule}
                onSelectModule={onSelectModule}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                t={t}
              />
            </ModuleErrorBoundary>
          )}
        </ScrollView>
      )}
    </>
  );
});
