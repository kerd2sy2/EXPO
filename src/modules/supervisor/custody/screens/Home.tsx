import React, { useCallback } from 'react';
import {
  Animated,
  View,
  ScrollView,
  RefreshControl,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../../../../types/delegate';
import { AhdaHeader } from '../components/AhdaHeader';
import { AhdaProfileScreen } from './Profile';
import { AhdaDayExpensesScreen } from './DayExpenses';
import { AhdaReportPreviewModal } from '../modals/report-preview/ReportPreview';
import { AhdaNetCustodyCard } from '../components/AhdaNetCustodyCard';
import { AhdaCategoryGrid } from '../components/AhdaCategoryGrid';
import { AhdaDayExpensesSummaryCard } from '../components/AhdaDayExpensesSummaryCard';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { CoinovaHeaderBackdrop, CoinovaAmbientScrollWash } from '../../../../components/common/CoinovaHeaderBackdrop';
import { HOME_HEADER_HEIGHT, useCollapsibleHomeHeader } from '../../../../hooks/app/useCollapsibleHomeHeader';
import {
  AhdaNetCustodyCardSkeleton,
  AhdaCategoryGridSkeleton,
  AhdaDayExpensesSummaryCardSkeleton,
} from '../../../../components/skeletons/CustodyHome';
import { CATEGORIES, ahdaHomeStyles as styles } from './home/helpers';
import { useAhdaBranchAndDate } from './home/useBranchAndDate';
import { useAhdaCustodyState } from './home/useState';
import { useAhdaCustodyMutations } from './home/useMutations';
import { AhdaHomeModalsSection } from './home/ModalsSection';
import { UserModuleType } from '../../../../guards/RoleRouter';

interface AhdaHomeScreenProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  currentUser: any;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onLogout: () => void;
  onToggleTheme: () => void;
  themePreference?: 'system' | 'light' | 'dark';
  onSelectThemePreference?: (pref: 'system' | 'light' | 'dark') => void;
  onUpdateUser?: (updated: any) => void;
  initialAction?: string;
}

export const AhdaHomeScreen: React.FC<AhdaHomeScreenProps> = ({
  colors,
  isDarkMode,
  currentUser,
  activeModule,
  onSelectModule,
  onLogout,
  onToggleTheme,
  themePreference,
  onSelectThemePreference,
  onUpdateUser,
  initialAction,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? 24 : 0);

  const branchAndDate = useAhdaBranchAndDate(currentUser);
  const state = useAhdaCustodyState({
    currentUser,
    onUpdateUser,
    initialAction,
    branchAndDate,
  });

  const mutations = useAhdaCustodyMutations({
    currentUser,
    onUpdateUser,
    selectedDate: branchAndDate.selectedDate,
    updateSelectedDate: branchAndDate.updateSelectedDate,
    activeBranch: branchAndDate.activeBranch,
    days: state.days,
    setDays: state.setDays,
    dayLogs: state.dayLogs,
    currentDay: state.currentDay,
    effectiveOpeningBalance: state.effectiveOpeningBalance,
    activeStoredLedger: state.activeStoredLedger,
    setActiveStoredLedger: state.setActiveStoredLedger,
    loadCustodyData: state.loadCustodyData,
    canAddCustody: state.canAddCustody,
    canAddExpense: state.canAddExpense,
    canDeleteCustody: state.canDeleteCustody,
    addCustodyAmount: state.addCustodyAmount,
    setAddCustodyAmount: state.setAddCustodyAmount,
    setShowAddCustodyModal: state.setShowAddCustodyModal,
    setAddCustodyLoading: state.setAddCustodyLoading,
    setAlertConfig: state.setAlertConfig,
    selectedCategory: state.selectedCategory,
    expenseAmount: state.expenseAmount,
    setExpenseAmount: state.setExpenseAmount,
    expenseRecipient: state.expenseRecipient,
    setExpenseRecipient: state.setExpenseRecipient,
    exportNumber: state.exportNumber,
    setExportNumber: state.setExportNumber,
    invoiceImageUri: state.invoiceImageUri,
    setInvoiceImageUri: state.setInvoiceImageUri,
    setShowAddExpenseModal: state.setShowAddExpenseModal,
    setAddExpenseLoading: state.setAddExpenseLoading,
    editingExpense: state.editingExpense,
    setEditingExpense: state.setEditingExpense,
    editCategory: state.editCategory,
    setEditCategory: state.setEditCategory,
    editAmount: state.editAmount,
    setEditAmount: state.setEditAmount,
    editRecipient: state.editRecipient,
    setEditRecipient: state.setEditRecipient,
    editExportNumber: state.editExportNumber,
    setEditExportNumber: state.setEditExportNumber,
    editImageUri: state.editImageUri,
    setEditImageUri: state.setEditImageUri,
    editDate: state.editDate,
    setEditDate: state.setEditDate,
    setEditLoading: state.setEditLoading,
    setExportingExcel: state.setExportingExcel,
  });

  const handlePressProfile = useCallback(() => state.setShowProfile(true), [state]);
  const handlePressSearch = useCallback(() => state.setShowSearchModal(true), [state]);
  const activeViewKey = state.showProfile
    ? 'profile'
    : state.showReportPreviewModal
      ? 'report-preview'
      : state.showDayExpensesPage
        ? 'expenses'
        : 'home';
  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(activeViewKey);

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />

      {state.showProfile ? (
        <View style={{ flex: 1 }}>
          <ModuleErrorBoundary moduleName="الملف الشخصي للعهدة" colors={colors} onReset={() => state.setShowProfile(false)}>
            <AhdaProfileScreen
              currentUser={currentUser}
              colors={colors}
              isDarkMode={isDarkMode}
              activeModule={activeModule}
              onSelectModule={onSelectModule}
              onBack={() => state.setShowProfile(false)}
              onLogout={onLogout}
              onToggleTheme={onToggleTheme}
              themePreference={themePreference}
              onSelectThemePreference={onSelectThemePreference}
              onUpdateUser={onUpdateUser}
              topInset={topInset}
              headerTranslateY={headerTranslateY}
              headerContentOpacity={headerContentOpacity}
              onScroll={handleHomeScroll}
            />
          </ModuleErrorBoundary>
        </View>
      ) : state.showReportPreviewModal ? (
        <View style={{ flex: 1 }}>
          <ModuleErrorBoundary moduleName="معاينة تقرير PDF" onReset={() => state.setShowReportPreviewModal(false)}>
            <AhdaReportPreviewModal
              visible={true}
              currentDay={
                state.currentDay
                  ? { ...state.currentDay, ledger_image_url: state.activeStoredLedger || state.currentDay.ledger_image_url }
                  : null
              }
              selectedDate={branchAndDate.selectedDate}
              currentUser={currentUser}
              dayLogs={state.dayLogs}
              effectiveOpeningBalance={state.effectiveOpeningBalance}
              colors={colors}
              isDarkMode={isDarkMode}
              loading={state.exportingExcel}
              onClose={() => state.setShowReportPreviewModal(false)}
              onExportAndShare={async () => {
                await mutations.handleExportPdf('share');
              }}
              onPreviewImage={(url) => state.setPreviewImage(url)}
              onUpdateLedgerImage={mutations.handleSaveLedgerImage}
              topInset={topInset}
              headerTranslateY={headerTranslateY}
              headerContentOpacity={headerContentOpacity}
              onScroll={handleHomeScroll}
            />
          </ModuleErrorBoundary>
        </View>
      ) : state.showDayExpensesPage ? (
        <View style={{ flex: 1 }}>
          <ModuleErrorBoundary moduleName="مصروفات اليوم" colors={colors} onReset={state.handleCloseDayExpenses}>
            <AhdaDayExpensesScreen
              currentDay={state.currentDay}
              selectedDate={branchAndDate.selectedDate}
              categoryFilter={state.selectedCategoryFilter}
              loading={state.loading}
              colors={colors}
              isDarkMode={isDarkMode}
              categories={CATEGORIES}
              dayLogs={state.dayLogs}
              currentUser={currentUser}
              onBack={state.handleCloseDayExpenses}
              onOpenAddExpense={() => state.handleOpenAddExpenseFast(state.selectedCategoryFilter)}
              onEditExpense={mutations.handleOpenEditExpense}
              onToggleExcludeExpense={mutations.handleToggleExcludeExpense}
              onDeleteExpense={mutations.handleDeleteExpense}
              onPreviewImage={(url) => state.setPreviewImage(url)}
              onReorderExpenses={mutations.handleReorderExpenses}
              initialExpenseDetails={state.initialExpenseForDetails}
              onClearInitialExpenseDetails={() => state.setInitialExpenseForDetails(null)}
              topInset={topInset}
              headerTranslateY={headerTranslateY}
              headerContentOpacity={headerContentOpacity}
              onScroll={handleHomeScroll}
            />
          </ModuleErrorBoundary>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={true}
            alwaysBounceVertical={true}
            overScrollMode="always"
            onScroll={handleHomeScroll}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingTop: topInset + HOME_HEADER_HEIGHT + 16,
                paddingBottom: insets.bottom > 0 ? insets.bottom + 12 : 20,
                gap: 14,
              },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={state.refreshing}
                onRefresh={state.onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
                progressViewOffset={topInset + HOME_HEADER_HEIGHT}
                progressBackgroundColor={colors.card}
              />
            }
          >
            {state.loading ? (
              <>
                <AhdaNetCustodyCardSkeleton colors={colors} isDarkMode={isDarkMode} />
                <AhdaCategoryGridSkeleton colors={colors} isDarkMode={isDarkMode} />
                <AhdaDayExpensesSummaryCardSkeleton colors={colors} isDarkMode={isDarkMode} />
              </>
            ) : (
              <>
                <ModuleErrorBoundary moduleName="ملخص رصيد العهدة" colors={colors}>
                  <AhdaNetCustodyCard
                    currentDay={state.currentDay}
                    effectiveOpeningBalance={state.effectiveOpeningBalance}
                    custodyAddedLogs={state.custodyAddedLogs}
                    colors={colors}
                    isDarkMode={isDarkMode}
                    selectedDate={branchAndDate.selectedDate}
                    onPressCard={state.handleOpenAddCustodyFast}
                    onPressManageLogs={() => state.setShowLogsSheet(true)}
                    onSwipePrevDay={() => branchAndDate.changeDateByDays(-1)}
                    onSwipeNextDay={() => branchAndDate.changeDateByDays(1)}
                    onPressDatePicker={branchAndDate.handlePressDatePicker}
                    onResetToToday={branchAndDate.handleResetToToday}
                  />
                </ModuleErrorBoundary>

                <ModuleErrorBoundary moduleName="تصنيفات المصروفات" colors={colors}>
                  <AhdaCategoryGrid
                    categories={CATEGORIES}
                    currentDay={state.currentDay}
                    colors={colors}
                    isDarkMode={isDarkMode}
                    onSelectCategory={(catKey) => state.handleOpenAddExpenseFast(catKey)}
                    onLongPressCategory={(catKey) => {
                      state.setInitialExpenseForDetails(null);
                      state.setSelectedCategoryFilter(catKey);
                      state.setShowDayExpensesPage(true);
                    }}
                  />
                </ModuleErrorBoundary>

                <ModuleErrorBoundary moduleName="ملخص مصروفات اليوم" colors={colors}>
                  <AhdaDayExpensesSummaryCard
                    currentDay={state.currentDay}
                    colors={colors}
                    isDarkMode={isDarkMode}
                    loadingPdf={state.exportingExcel}
                    onPress={() => {
                      state.setInitialExpenseForDetails(null);
                      state.setSelectedCategoryFilter(null);
                      state.setShowDayExpensesPage(true);
                    }}
                    onPressPdf={async () => {
                      const expensesCount = state.currentDay?.expenses?.length || 0;
                      if (expensesCount === 0) {
                        state.setShowNoInvoicesNoticeModal(true);
                      } else {
                        await mutations.handleExportPdf('share');
                      }
                    }}
                    onLongPressPdf={() => {
                      const expensesCount = state.currentDay?.expenses?.length || 0;
                      if (expensesCount === 0) {
                        state.setShowNoInvoicesNoticeModal(true);
                      } else {
                        state.setShowReportPreviewModal(true);
                      }
                    }}
                  />
                </ModuleErrorBoundary>
              </>
            )}
          </ScrollView>

          {/* Collapsible Floating Header (Unified StatusBar + Header seamless Coinova gradient) */}
          <Animated.View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              zIndex: 30,
              height: topInset + HOME_HEADER_HEIGHT,
              paddingTop: topInset,
              backgroundColor: 'transparent',
              elevation: 0,
              transform: [{ translateY: headerTranslateY }],
            }}
          >
            <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
            <Animated.View style={{ flex: 1, opacity: headerContentOpacity }}>
              <ModuleErrorBoundary moduleName="شريط العهدة العلوي" colors={colors}>
                <AhdaHeader
                  user={currentUser}
                  colors={colors}
                  isDarkMode={isDarkMode}
                  activeBranchName={branchAndDate.activeBranch.name}
                  canSwitchBranch={branchAndDate.canSwitchBranch}
                  onPressProfile={handlePressProfile}
                  onPressSearch={handlePressSearch}
                  onPressBranchSelector={branchAndDate.handlePressBranchSelector}
                  onPressDatePicker={branchAndDate.handlePressDatePicker}
                  onResetToToday={branchAndDate.handleResetToToday}
                />
              </ModuleErrorBoundary>
            </Animated.View>
          </Animated.View>
        </>
      )}

      <AhdaHomeModalsSection
        colors={colors}
        isDarkMode={isDarkMode}
        currentUser={currentUser}
        branchAndDate={branchAndDate}
        state={state}
        mutations={mutations}
      />
    </View>
  );
};
