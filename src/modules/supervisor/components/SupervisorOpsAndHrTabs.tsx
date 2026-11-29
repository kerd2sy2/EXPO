import React from 'react';
import { View } from 'react-native';
import { ModuleErrorBoundary } from '../../../components/error-boundaries/ModuleErrorBoundary';
import { OperationsScreen } from '../screens/operations/Operations';
import { OilChangeScreen } from '../screens/fleet-oil/OilChange';
import { FleetOilScreen } from '../screens/fleet-oil/FleetOil';
import { SupervisorReportScreen } from '../screens/supervisor-report/Report';
import { AdvanceRequestScreen } from '../screens/advances/Request';
import { EmployeesScreen } from '../screens/employees/Employees';
import { IdentifiersScreen } from '../screens/identifiers/Identifiers';
import { NotificationsScreen } from '../screens/notifications/Notifications';
import { OrdersReviewScreen } from '../screens/orders-review/OrdersReview';
import { QuickShiftScreen } from '../screens/quick-shift/QuickShiftScreen';
import { HistoryScreen } from '../../../screens/history/History';
import { SupervisorTabContentProps } from './supervisorTabContentTypes';

export const SupervisorOpsAndHrTabs: React.FC<SupervisorTabContentProps> = React.memo((props) => {
  const {
    currentTab,
    colors,
    isDarkMode,
    isRTL,
    employee,
    branchScopedWorkingDelegates,
    branchScopedDelegates,
    pendingSessions,
    vehicles,
    loadingSupervisorData,
    fetchSupervisorData,
    handleHomeScroll,
    setCurrentTab,
    handleNavigateToTab,
    t,
    lang,
    pendingAdvances,
    pendingMaintenance,
    setPreviewPhoto,
    setTargetApprovalSessionId,
    setTargetApprovalEmployeeId,
    inventoryItems,
    loadingOperationsData,
    fetchOperationsData,
    handleVehicleDispensedOptimistic,
    reportInitialMode,
    advanceInitialMode,
    setReadNotifIds,
    notifHeaderActionsRef,
    ordersDatePickerOpen,
    setOrdersDatePickerOpen,
    ordersSearchPickerOpen,
    setOrdersSearchPickerOpen,
    historySessions,
    loadingHistory,
    selectedHistorySession,
    setSelectedHistorySession,
    selectedHistoryMonthKey,
    setSelectedHistoryMonthKey,
    setSelectedHistoryMonthLabel,
    fetchHistory,
    formatDateStr,
    formatTimeStr,
    monthlyTarget,
  } = props;

  if (currentTab === 'operations') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="العمليات والأسطول" colors={colors} onReset={() => fetchOperationsData(false, true)}>
          <OperationsScreen
            mode="all"
            inventoryItems={inventoryItems}
            vehicles={vehicles}
            employees={branchScopedDelegates}
            loading={loadingOperationsData}
            onRefresh={() => fetchOperationsData(false, true)}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'oil-change') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="تغيير زيت" colors={colors} onReset={() => fetchOperationsData(false, true)}>
          <OilChangeScreen
            vehicles={vehicles}
            delegates={branchScopedDelegates}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            loading={loadingOperationsData}
            onRefresh={() => fetchOperationsData(false, true)}
            adminName={employee?.name || 'المشرف'}
            onNavigateToTab={handleNavigateToTab}
            onVehicleDispensed={handleVehicleDispensedOptimistic}
            onScroll={handleHomeScroll}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'fleet-oil') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="متابعة زيوت الدبابات" colors={colors} onReset={() => fetchOperationsData(false, true)}>
          <FleetOilScreen
            vehicles={vehicles}
            delegates={branchScopedDelegates}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            loading={loadingOperationsData}
            onRefresh={() => fetchOperationsData(false, true)}
            adminName={employee?.name || 'المشرف'}
            onNavigateToTab={handleNavigateToTab}
            onVehicleDispensed={handleVehicleDispensedOptimistic}
            onScroll={handleHomeScroll}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'add-vehicle') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="إضافة مركبة جديدة" colors={colors} onReset={() => fetchOperationsData(false, true)}>
          <OperationsScreen
            mode="add-vehicle"
            inventoryItems={inventoryItems}
            vehicles={vehicles}
            employees={branchScopedDelegates}
            loading={loadingOperationsData}
            onRefresh={() => fetchOperationsData(false, true)}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'accident-report') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="بلاغ عن حادث" colors={colors} onReset={() => fetchOperationsData(false, true)}>
          <OperationsScreen
            mode="accidents"
            inventoryItems={inventoryItems}
            vehicles={vehicles}
            employees={branchScopedDelegates}
            loading={loadingOperationsData}
            onRefresh={() => fetchOperationsData(false, true)}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'supervisor-report') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="تقرير مشرف" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <SupervisorReportScreen
            initialMode={reportInitialMode}
            branchDelegates={branchScopedDelegates}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onSuccess={() => fetchSupervisorData(false, true)}
            onBack={() => setCurrentTab('home')}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'advance-request') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="سلفة" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <AdvanceRequestScreen
            initialMode={advanceInitialMode}
            branchDelegates={branchScopedDelegates}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onSuccess={() => fetchSupervisorData(false, true)}
            onBack={() => setCurrentTab('home')}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'identifiers') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="المعرفات" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <IdentifiersScreen
            employees={branchScopedDelegates.map((e) => ({
              ...e,
              is_working: branchScopedWorkingDelegates.some((w) => w.id === e.id),
            }))}
            onRefreshEmployees={() => fetchSupervisorData(false, true)}
            onScroll={handleHomeScroll}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'employees') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="إدارة الموظفين" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <EmployeesScreen
            employees={branchScopedDelegates.map((e) => ({
              ...e,
              is_working: branchScopedWorkingDelegates.some((w) => w.id === e.id),
            }))}
            vehicles={vehicles}
            loading={loadingSupervisorData}
            onRefresh={() => fetchSupervisorData(false, true)}
            onEmployeeUpdated={() => {
              fetchSupervisorData(false, true);
            }}
            onScroll={handleHomeScroll}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'notifications') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="مركز الإشعارات" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <NotificationsScreen
            pendingSessions={pendingSessions}
            workingDelegates={branchScopedWorkingDelegates}
            vehicles={vehicles}
            pendingMaintenance={pendingMaintenance}
            pendingAdvances={pendingAdvances}
            onNavigateToTab={(tab, meta) => {
              if (meta?.sessionId) setTargetApprovalSessionId(meta.sessionId);
              if (meta?.employeeId) setTargetApprovalEmployeeId(meta.employeeId);
              setCurrentTab(tab);
            }}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onRefresh={() => fetchSupervisorData(false, true)}
            loading={loadingSupervisorData}
            onReadStatusChange={(ids) => setReadNotifIds(new Set(ids))}
            onRegisterHeaderActions={(actions) => {
              notifHeaderActionsRef.current = actions;
            }}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'orders-review') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="مراجعة الطلبات" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <OrdersReviewScreen
            employees={branchScopedDelegates}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onPreviewPhoto={setPreviewPhoto}
            isDatePickerOpen={ordersDatePickerOpen}
            onOpenDatePicker={() => setOrdersDatePickerOpen(true)}
            onCloseDatePicker={() => setOrdersDatePickerOpen(false)}
            isSearchPickerOpen={ordersSearchPickerOpen}
            onOpenSearchPicker={() => setOrdersSearchPickerOpen?.(true)}
            onCloseSearchPicker={() => setOrdersSearchPickerOpen?.(false)}
            onScroll={handleHomeScroll}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'quick-shift') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary moduleName="إدارة الشفت" colors={colors} onReset={() => fetchSupervisorData(false, true)}>
          <QuickShiftScreen
            delegates={branchScopedDelegates}
            workingDelegates={branchScopedWorkingDelegates}
            vehicles={vehicles}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onCompleted={() => {
              fetchSupervisorData(false, true);
              fetchOperationsData(true, true);
            }}
            onScroll={handleHomeScroll}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  if (currentTab === 'history') {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ModuleErrorBoundary
          moduleName="سجل الشفتات"
          colors={colors}
          onReset={() => {
            if (employee?.id) fetchHistory(employee.id);
          }}
        >
          <HistoryScreen
            historySessions={historySessions}
            loading={loadingHistory}
            selectedSession={selectedHistorySession}
            onSelectSession={setSelectedHistorySession}
            selectedMonthKey={selectedHistoryMonthKey}
            onSelectMonthKey={(key, label) => {
              setSelectedHistoryMonthKey(key);
              setSelectedHistoryMonthLabel(label);
            }}
            onPreviewPhoto={setPreviewPhoto}
            formatDateStr={formatDateStr}
            formatTimeStr={formatTimeStr}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
            lang={lang}
            monthlyTarget={monthlyTarget}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  return null;
});
