import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, AppState } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { EmployeeProfile, WorkSession, TabType, ThemeColors, Language } from '../../../../types/delegate';
import { DelegateViolation } from '../../../../services/api';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { HomeShiftQuickCard } from '../../../../features/shift/components/HomeShiftQuickCard';
import { HomeScreenSkeleton } from '../../../../components/skeletons/Home';
import { homeScreenStyles as styles } from './homeScreenStyles';
import { HomeTargetAndCelebration } from './HomeTargetAndCelebration';
import { HomeOilStatusCard } from './HomeOilStatusCard';
import { hasCachedOilStatus, preloadOilStatus } from './oilStatusCache';
import { HomeKpiStatsGrid } from './HomeKpiStatsGrid';
import { WorkingDaysSheet } from './WorkingDaysSheet';
import { SalaryDetailsSheet } from './SalaryDetailsSheet';
import { COMPLAINTS_COPY } from '../complaints/complaintTypes';
import { ADVANCES_COPY, EmployeeAdvanceItem } from '../advances/advanceTypes';
import { PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { rewardsApi, ScratchRewardItem } from '../../../../services/api/rewardsApi';
import { HomeRewardBanner } from '../../components/rewards/HomeRewardBanner';
import { ScratchRewardSheet } from '../../components/rewards/ScratchRewardSheet';

interface HomeScreenProps {
  employee: EmployeeProfile;
  refreshing?: boolean;
  activeSession: WorkSession | null;
  isSessionSyncing?: boolean;
  isHomeLoading?: boolean;
  historySessions: WorkSession[];
  totalApprovedOrdersCount: number;
  pendingOrdersCount?: number;
  monthlyTarget: number;
  isTargetAchieved: boolean;
  expectedSalary: number;
  targetProgressPct: number;
  remainingOrdersToTarget: number;
  perAppTargets?: PerAppTargetSummary[];
  setParentScrollEnabled?: (enabled: boolean) => void;
  elapsedTime?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang?: Language;
  onNavigateToTab: (tab: TabType) => void;
  onStartShiftClick?: () => void;
  violations?: DelegateViolation[];
  totalViolationsAmount?: number;
  deductedViolationsAmount?: number;
  advances?: EmployeeAdvanceItem[];
  onShowCelebration?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = React.memo(({
  employee,
  refreshing = false,
  activeSession,
  isSessionSyncing = false,
  isHomeLoading = false,
  historySessions,
  totalApprovedOrdersCount,
  pendingOrdersCount = 0,
  monthlyTarget,
  isTargetAchieved,
  expectedSalary,
  targetProgressPct,
  remainingOrdersToTarget,
  perAppTargets,
  setParentScrollEnabled,
  elapsedTime,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang = 'ar',
  onNavigateToTab,
  onStartShiftClick,
  violations = [],
  totalViolationsAmount = 0,
  deductedViolationsAmount = 0,
  advances = [],
  onShowCelebration,
}) => {
  const totalDuePending = Math.max(0, totalViolationsAmount - deductedViolationsAmount);

  const currentMonthWorkingDays = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const uniqueDays = new Set<string>();

    (historySessions || []).forEach((s) => {
      if (!s || s.status === 'CANCELLED' || !s.start_time) return;
      try {
        const d = new Date(s.start_time);
        if (!isNaN(d.getTime()) && d.getFullYear() === currentYear && d.getMonth() === currentMonth) {
          uniqueDays.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
        }
      } catch { }
    });

    if (activeSession?.start_time) {
      try {
        const d = new Date(activeSession.start_time);
        if (!isNaN(d.getTime()) && d.getFullYear() === currentYear && d.getMonth() === currentMonth) {
          uniqueDays.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
        }
      } catch { }
    }

    return uniqueDays.size;
  }, [historySessions, activeSession]);

  const activeBike = (activeSession?.motorcycle_number || employee?.motorcycle_number || '').trim();
  const [showWorkingDaysSheet, setShowWorkingDaysSheet] = useState(false);
  const [showSalarySheet, setShowSalarySheet] = useState(false);
  const [activeRewards, setActiveRewards] = useState<ScratchRewardItem[]>([]);
  const [openReward, setOpenReward] = useState<ScratchRewardItem | null>(null);
  const autoOpenedRewardIdRef = useRef<string | null>(null);

  const loadMyRewards = useCallback(async (forceRefresh = false) => {
    if (!employee?.id) return;
    const list = await rewardsApi.getMyActiveRewards(forceRefresh);
    setActiveRewards(list);
    const firstPending = list.find((r) => r.status === 'PENDING');
    if (firstPending && autoOpenedRewardIdRef.current !== firstPending.id) {
      autoOpenedRewardIdRef.current = firstPending.id;
      setOpenReward(firstPending);
    }
  }, [employee?.id]);

  useEffect(() => {
    void loadMyRewards();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void loadMyRewards(true);
    });
    return () => sub.remove();
  }, [loadMyRewards]);

  useEffect(() => {
    if (refreshing) {
      void loadMyRewards(true);
    }
  }, [refreshing, loadMyRewards]);

  const handleRewardScratched = useCallback(async (reward: ScratchRewardItem) => {
    setActiveRewards((prev) =>
      prev.map((r) => (r.id === reward.id ? { ...r, status: 'SCRATCHED' } : r))
    );
    setOpenReward((prev) => (prev && prev.id === reward.id ? { ...prev, status: 'SCRATCHED' } : prev));
    await rewardsApi.scratchReward(reward.id).catch(() => {});
  }, []);

  // Preload oil status silently in background — NEVER block the entire Home screen waiting on it!
  useEffect(() => {
    if (!hasCachedOilStatus(employee?.id, activeBike)) {
      preloadOilStatus(employee?.id, activeBike).catch(() => { });
    }
  }, [employee?.id, activeBike]);

  if (isHomeLoading) {
    return (
      <HomeScreenSkeleton
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        isMultiApp={(perAppTargets?.length || 0) >= 2}
      />
    );
  }

  return (
    <View style={styles.tabContainer}>
      {/* 0. Instant Scratch Reward Banner (disappears automatically once supervisor confirms payout) */}
      {activeRewards.length > 0 && (
        <ModuleErrorBoundary moduleName="كرت المكافأة الفورية" colors={colors}>
          {activeRewards.map((reward) => (
            <HomeRewardBanner
              key={reward.id}
              reward={reward}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              lang={lang}
              onPress={() => setOpenReward(reward)}
            />
          ))}
        </ModuleErrorBoundary>
      )}

      {/* 1. Monthly Target (Single-app renders inside unifiedSummaryCard; Multi-app renders standalone swipe deck) */}
      <HomeTargetAndCelebration
        totalApprovedOrdersCount={totalApprovedOrdersCount}
        monthlyTarget={monthlyTarget}
        isTargetAchieved={isTargetAchieved}
        targetProgressPct={targetProgressPct}
        remainingOrdersToTarget={remainingOrdersToTarget}
        perAppTargets={perAppTargets}
        setParentScrollEnabled={setParentScrollEnabled}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        t={t}
        onShowCelebration={onShowCelebration}
      />

      {/* 2. Working Days & Expected Salary */}
      <HomeKpiStatsGrid
        employee={employee}
        activeSession={activeSession}
        currentMonthWorkingDays={currentMonthWorkingDays}
        expectedSalary={expectedSalary}
        isTargetAchieved={isTargetAchieved}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
        t={t}
        section="kpis"
        onPressWorkingDays={() => setShowWorkingDaysSheet(true)}
        onPressExpectedSalary={() => setShowSalarySheet(true)}
      />

      {/* 3. Vehicle Oil Status (with Saudi Motorcycle Plate) */}
      <HomeOilStatusCard
        employee={employee}
        activeSession={activeSession}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />

      {/* 5. Quick Access & Shift Action */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.quickAccess}
        </Text>
      </View>

      <HomeShiftQuickCard
        activeSession={activeSession}
        isSessionSyncing={isSessionSyncing}
        elapsedTime={elapsedTime}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        t={t}
        onNavigateToTab={onNavigateToTab}
        onStartShiftClick={onStartShiftClick}
      />

      <ModuleErrorBoundary moduleName="كرت سجل الشفتات" colors={colors}>
        <TouchableOpacity
          style={[
            styles.groupedActionsCard,
            styles.groupedActionRow,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
          activeOpacity={0.75}
          onPress={() => onNavigateToTab('history')}
        >
          <View
            style={[
              styles.quickCardIconCircle,
              { backgroundColor: isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9' },
            ]}
          >
            <Ionicons name="receipt-outline" size={20} color={isDarkMode ? '#f5f5f5' : '#212121'} />
          </View>
          <View style={styles.quickCardTextCol}>
            <Text style={[styles.quickCardTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.quickHistoryTitle}
            </Text>
            <Text style={[styles.quickCardSub, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.quickHistorySub}
            </Text>
          </View>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </ModuleErrorBoundary>

      <ModuleErrorBoundary moduleName="كرت طلب سلفة مالية" colors={colors}>
        <TouchableOpacity
          style={[
            styles.groupedActionsCard,
            styles.groupedActionRow,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
          activeOpacity={0.75}
          onPress={() => onNavigateToTab('advances')}
        >
          <View
            style={[
              styles.quickCardIconCircle,
              { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe' },
            ]}
          >
            <Ionicons name="cash-outline" size={20} color={isDarkMode ? '#f5f5f5' : '#212121'} />
          </View>
          <View style={styles.quickCardTextCol}>
            <Text style={[styles.quickCardTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {(ADVANCES_COPY[lang] || ADVANCES_COPY.ar).cardTitle}
            </Text>
            <Text style={[styles.quickCardSub, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left', marginTop: 2 }]}>
              {(ADVANCES_COPY[lang] || ADVANCES_COPY.ar).cardSub}
            </Text>
          </View>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </ModuleErrorBoundary>

      <ModuleErrorBoundary moduleName="كرت المخالفات والجزاءات" colors={colors}>
        <TouchableOpacity
          style={[
            styles.groupedActionsCard,
            styles.groupedActionRow,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
          activeOpacity={0.75}
          onPress={() => onNavigateToTab('violations')}
        >
          <View
            style={[
              styles.quickCardIconCircle,
              {
                backgroundColor:
                  violations.length > 0 && totalDuePending > 0
                    ? isDarkMode
                      ? 'rgba(239, 68, 68, 0.18)'
                      : '#fee2e2'
                    : isDarkMode
                      ? 'rgba(16, 185, 129, 0.18)'
                      : '#dcfce7',
              },
            ]}
          >
            <MaterialCommunityIcons
              name={violations.length > 0 ? 'shield-alert-outline' : 'shield-check-outline'}
              size={20}
              color={isDarkMode ? '#f5f5f5' : '#212121'}
            />
          </View>
          <View style={styles.quickCardTextCol}>
            <View style={[styles.quickCardTitleRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text style={[styles.quickCardTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                {t.quickViolationsTitle || 'المخالفات والجزاءات'}
              </Text>
            </View>
            <Text
              style={[
                styles.quickCardSub,
                { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left', marginTop: 2 },
              ]}
            >
              {violations.length > 0
                ? totalDuePending > 0
                  ? t.pendingDuesNotice
                    ? t.pendingDuesNotice.replace('{amount}', totalDuePending.toLocaleString('en-US'))
                    : `المتبقي عليك: ${totalDuePending.toLocaleString('en-US')} ر.س`
                  : t.allDuesPaid || 'تم سداد كامل المستحقات (لا يوجد متبقي)'
                : t.noViolationsSub || 'سجلك نظيف! لا توجد مخالفات أو جزاءات مسجلة'}
            </Text>
          </View>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </ModuleErrorBoundary>

      <ModuleErrorBoundary moduleName="كرت الشكاوى" colors={colors}>
        <TouchableOpacity
          style={[
            styles.groupedActionsCard,
            styles.groupedActionRow,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
              marginBottom: 0,
            },
          ]}
          activeOpacity={0.75}
          onPress={() => onNavigateToTab('complaints')}
        >
          <View
            style={[
              styles.quickCardIconCircle,
              { backgroundColor: isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe' },
            ]}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={20}
              color={isDarkMode ? '#f5f5f5' : '#212121'}
            />
          </View>
          <View style={styles.quickCardTextCol}>
            <Text style={[styles.quickCardTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {(COMPLAINTS_COPY[lang] || COMPLAINTS_COPY.ar).cardTitle}
            </Text>
            <Text
              style={[
                styles.quickCardSub,
                { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left', marginTop: 2 },
              ]}
            >
              {(COMPLAINTS_COPY[lang] || COMPLAINTS_COPY.ar).cardSub}
            </Text>
          </View>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </ModuleErrorBoundary>

      <WorkingDaysSheet
        visible={showWorkingDaysSheet}
        onClose={() => setShowWorkingDaysSheet(false)}
        historySessions={historySessions}
        activeSession={activeSession}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />

      <SalaryDetailsSheet
        visible={showSalarySheet}
        onClose={() => setShowSalarySheet(false)}
        totalApprovedOrdersCount={totalApprovedOrdersCount}
        pendingOrdersCount={pendingOrdersCount}
        monthlyTarget={monthlyTarget}
        advances={advances}
        isTargetAchieved={isTargetAchieved}
        expectedSalary={expectedSalary}
        perAppTargets={perAppTargets}
        violations={violations}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
      <ScratchRewardSheet
        visible={Boolean(openReward)}
        reward={openReward}
        employeeName={employee?.name || ''}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
        onScratched={handleRewardScratched}
        onClose={() => {
          setOpenReward(null);
          void loadMyRewards();
        }}
      />
    </View>
  );
});
