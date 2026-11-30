import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, ScrollView, RefreshControl } from 'react-native';
import { ThemeColors, TabType, WorkSession } from '../../../../types/delegate';
import { BranchStats, DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { DashboardSkeleton } from '../../../../components/skeletons/Dashboard';
import { WidgetErrorBoundary } from '../../../../components/error-boundaries/WidgetErrorBoundary';
import { dashboardStyles as styles } from './dashboardStyles';
import { computeDashboardAnalytics } from './dashboardHelpers';
import { DashboardHeroCard } from './DashboardHeroCard';
import { DashboardKpiGrid } from './DashboardKpiGrid';
import {
  DashboardDistributionAndShortcuts,
  DashboardShortcutItem,
} from './DashboardDistributionAndShortcuts';
import { SupervisorQuickMenuModal } from './SupervisorQuickMenuModal';
import { DashboardKpiRankingModal, KpiRankingMetric } from './DashboardKpiRankingModal';

interface DashboardScreenProps {
  adminName: string;
  branchName: string;
  stats: BranchStats;
  workingDelegates: DelegateWithStatus[];
  allDelegates?: DelegateWithStatus[];
  pendingSessions?: WorkSession[];
  branchSessions?: WorkSession[];
  vehicles?: VehicleItem[];
  approvedOrdersCount?: number;
  approvedKmCount?: number;
  approvedFuelCount?: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onNavigateToTab: (tab: TabType) => void;
  onOpenOverrideModal?: () => void;
  onOpenReportModal?: (preferredMode?: 'list' | 'create') => void;
  onOpenOperationVideosModal?: () => void;
  onOpenOhdaApp?: () => void;
  hasCustody?: boolean;
  onRefresh: () => void;
  refreshing: boolean;
  loading?: boolean;
  contentContainerStyle?: any;
  onScroll?: (event: any) => void;
  scrollEventThrottle?: number;
  progressViewOffset?: number;
  scrollRef?: any;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = React.memo(({
  stats,
  workingDelegates,
  allDelegates = [],
  pendingSessions = [],
  branchSessions = [],
  vehicles = [],
  approvedOrdersCount,
  approvedKmCount,
  approvedFuelCount,
  colors,
  isDarkMode,
  isRTL,
  onNavigateToTab,
  onOpenReportModal,
  onOpenOperationVideosModal,
  onOpenOhdaApp,
  hasCustody = false,
  onRefresh,
  refreshing,
  loading = false,
  contentContainerStyle,
  onScroll,
  scrollEventThrottle = 16,
  progressViewOffset = 0,
  scrollRef,
}) => {
  const [quickMenuVisible, setQuickMenuVisible] = useState(false);
  const [kpiRankingMetric, setKpiRankingMetric] = useState<KpiRankingMetric | null>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_SUPERVISOR_MENU', () => {
      setQuickMenuVisible(true);
    });
    return () => sub.remove();
  }, []);

  const analyticsData = useMemo(
    () =>
      computeDashboardAnalytics(
        allDelegates,
        workingDelegates,
        stats,
        pendingSessions,
        vehicles
      ),
    [allDelegates, workingDelegates, stats, pendingSessions, vehicles]
  );

  // 60-30-10 Color Discipline: ONLY Approvals (مركز الموافقات) is highlighted in Orange (#ea580c); all other icons use unified Slate
  const slateColor = isDarkMode ? '#94a3b8' : '#334155';
  const primaryShortcuts: DashboardShortcutItem[] = [
    { title: 'إدارة الشفت', sub: 'بحث عن مندوب، تغيير الدباب والتطبيقات', icon: 'play-circle-outline', color: '#10b981', onPress: () => onNavigateToTab('quick-shift') },
    { title: 'مركز الموافقات', sub: `${analyticsData.completedPendingCount} بانتظار الاعتماد`, icon: 'checkmark-done-circle-outline', color: '#e15200', badgeCount: analyticsData.completedPendingCount, onPress: () => onNavigateToTab('approvals') },
    { title: 'تغيير الزيت', sub: 'متابعة زيوت الدبابات', icon: 'construct-outline', color: '#f59e0b', onPress: () => onNavigateToTab('fleet-oil') },
  ];

  // All remaining sections neatly inside the header quick-menu modal (الأقسام والاختصارات)
  const secondaryShortcuts: DashboardShortcutItem[] = [
    { title: 'المعرفات', sub: 'حالة معرفات نينجا وكيتا وسجل التسليم', icon: 'id-card-outline', color: '#8b5cf6', onPress: () => onNavigateToTab('identifiers') },
    { title: 'تعديل الموظفين', sub: 'بيانات المناديب والمفاتيح', icon: 'people-outline', color: '#3b82f6', onPress: () => onNavigateToTab('employees') },
    { title: 'صرف السلف', sub: 'تسليم السلف المعتمدة', icon: 'cash-outline', color: '#10b981', onPress: () => onNavigateToTab('advances-disbursement') },
    { title: 'الغيابات', sub: 'متابعة وتسجيل الغياب', icon: 'calendar-clear-outline', color: '#ef4444', onPress: () => onNavigateToTab('absences') },
    { title: 'مراجعة الطلبات', sub: 'سجل الطلبات اليومي', icon: 'list-circle-outline', color: '#8b5cf6', onPress: () => onNavigateToTab('orders-review') },
    { title: 'المخزن والعهد', sub: 'المخزون والمستلزمات', icon: 'cube-outline', color: '#f59e0b', onPress: () => onNavigateToTab('operations') },
    { title: 'التقارير والسلف', sub: 'رفع تقرير مشرف', icon: 'document-text-outline', color: '#0ea5e9', onPress: () => onOpenReportModal?.('list') },
    ...(hasCustody && onOpenOhdaApp
      ? [{ title: 'العهدة', sub: 'إدارة مصروفات الفرع', icon: 'wallet-outline', color: '#e15200', onPress: onOpenOhdaApp }]
      : []),
  ];

  const rawOrdersCount = approvedOrdersCount !== undefined ? approvedOrdersCount : (stats.todayOrdersCount || 0);
  const rawKmCount = approvedKmCount !== undefined ? approvedKmCount : 0;
  const rawFuelCount = approvedFuelCount !== undefined ? approvedFuelCount : 0;

  const displayedOrdersCount = Number(rawOrdersCount || 0);
  const displayedKmCount =
    Number(rawKmCount || 0) % 1 === 0 ? String(Number(rawKmCount || 0)) : Number(rawKmCount || 0).toFixed(1);
  const displayedFuelCount = String(Math.round(Number(rawFuelCount || 0)));

  if (loading) {
    return (
      <ScrollView
        ref={scrollRef}
        style={[styles.container, { backgroundColor: 'transparent' }]}
        contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
      >
        <DashboardSkeleton colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.container, { backgroundColor: 'transparent' }]}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={scrollEventThrottle}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[colors.primary]}
          tintColor={colors.primary}
          progressViewOffset={progressViewOffset}
        />
      }
    >
      <WidgetErrorBoundary widgetName="مؤشرات الأداء الرئيسية">
        <DashboardHeroCard
          analyticsData={analyticsData}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onOpenFieldTracking={() => onNavigateToTab('field')}
        />
      </WidgetErrorBoundary>

      <WidgetErrorBoundary widgetName="مؤشرات اليوم والأسطول">
        <DashboardKpiGrid
          displayedOrdersCount={displayedOrdersCount}
          displayedKmCount={displayedKmCount}
          displayedFuelCount={displayedFuelCount}
          oilDueCount={analyticsData.oilDueCount}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onPressOrders={() => setKpiRankingMetric('orders')}
          onPressKm={() => setKpiRankingMetric('km')}
          onPressFuel={() => setKpiRankingMetric('fuel')}
          onPressOilDue={() => onNavigateToTab('oil-change')}
        />
      </WidgetErrorBoundary>

      <WidgetErrorBoundary widgetName="الوصول السريع">
        <DashboardDistributionAndShortcuts
          analyticsData={analyticsData}
          shortcuts={primaryShortcuts}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onOpenOperationVideosModal={onOpenOperationVideosModal}
          onOpenOhdaApp={onOpenOhdaApp}
          hasCustody={hasCustody}
        />
      </WidgetErrorBoundary>

      <SupervisorQuickMenuModal
        visible={quickMenuVisible}
        items={secondaryShortcuts}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onClose={() => setQuickMenuVisible(false)}
      />

      <DashboardKpiRankingModal
        visible={kpiRankingMetric !== null}
        metric={kpiRankingMetric || 'orders'}
        onChangeMetric={setKpiRankingMetric}
        sessions={branchSessions}
        allDelegates={allDelegates}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onClose={() => setKpiRankingMetric(null)}
      />
    </ScrollView>
  );
});
