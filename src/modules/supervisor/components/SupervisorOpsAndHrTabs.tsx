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
import { OrdersReviewScreen } from '../screens/orders-review/OrdersReview';
import { QuickShiftScreen } from '../screens/quick-shift/QuickShiftScreen';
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
    vehicles,
    loadingSupervisorData,
    fetchSupervisorData,
    handleHomeScroll,
    setCurrentTab,
    handleNavigateToTab,
    setPreviewPhoto,
    inventoryItems,
    loadingOperationsData,
    fetchOperationsData,
    handleVehicleDispensedOptimistic,
    reportInitialMode,
    advanceInitialMode,
    ordersDatePickerOpen,
    setOrdersDatePickerOpen,
    ordersSearchPickerOpen,
    setOrdersSearchPickerOpen,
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

  return null;
});
