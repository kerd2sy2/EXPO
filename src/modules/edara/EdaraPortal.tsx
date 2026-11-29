import React, { useState, useEffect, useCallback } from 'react';
import {
  Animated,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { EmployeeProfile, ThemeColors } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { apiRequest, formatImageUrl } from '../../services/api';
import { custodyService } from '../supervisor/custody/services/custodyApi';
import { notificationService } from '../../services/notifications/notifications';
import { NotificationsBottomSheet } from '../../components/modals/common/Notifications';
import { UserModuleType } from '../../guards/RoleRouter';
import { HomeHeader } from '../../components/HomeHeader';
import { CoinovaHeaderBackdrop, CoinovaAmbientScrollWash } from '../../components/common/CoinovaHeaderBackdrop';
import { useCollapsibleHomeHeader, HOME_HEADER_HEIGHT } from '../../hooks/app/useCollapsibleHomeHeader';
import { EdaraProfileView } from './EdaraProfileView';

export interface EdaraPortalProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  topInset: number;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onLogout: () => void;
  onToggleTheme: () => void;
}

export const EdaraPortal: React.FC<EdaraPortalProps> = ({
  employee,
  colors,
  isDarkMode,
  isRTL,
  topInset,
  activeModule,
  onSelectModule,
  onLogout,
  onToggleTheme,
}) => {
  const [showProfile, setShowProfile] = useState(false);
  const [showNotificationsSheet, setShowNotificationsSheet] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [branchStats, setBranchStats] = useState({
    activeDelegates: 0,
    totalDelegates: 0,
    todayOrders: 0,
    custodyBalance: 0,
  });

  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(
    showProfile ? 'profile' : 'home'
  );

  const loadData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [empRes, custodyRes] = await Promise.allSettled([
        apiRequest<{ data: any[] }>('/employees?limit=200'),
        custodyService.getDays(),
      ]);

      let totalEmp = 0;
      let activeEmp = 0;
      if (empRes.status === 'fulfilled' && empRes.value?.data) {
        totalEmp = empRes.value.data.length;
        activeEmp = empRes.value.data.filter((e) => e.status === 'WORKING' || e.is_working).length;
      }

      let balance = 0;
      if (custodyRes.status === 'fulfilled' && Array.isArray(custodyRes.value) && custodyRes.value[0]) {
        balance = custodyRes.value[0].closing_balance || 0;
      }

      setBranchStats({
        activeDelegates: activeEmp,
        totalDelegates: totalEmp,
        todayOrders: 0,
        custodyBalance: balance,
      });
    } catch {
      // Non-blocking
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    notificationService
      .getPersonalNotifications('edara')
      .then((list) => {
        const unread = list.filter((n) => String(n.status || '').toLowerCase() === 'unread').length;
        setUnreadNotifCount(unread);
      })
      .catch(() => {});
  }, [loadData]);

  if (showProfile) {
    return (
      <ModuleErrorBoundary moduleName="الملف الشخصي للإدارة" colors={colors}>
        <EdaraProfileView
          employee={employee}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          topInset={topInset}
          activeModule={activeModule}
          onSelectModule={onSelectModule}
          onBack={() => setShowProfile(false)}
          onToggleTheme={onToggleTheme}
          onLogout={onLogout}
        />
      </ModuleErrorBoundary>
    );
  }

  const rawEmpPhoto = employee?.personal_image || (employee as any)?.avatar || null;
  const empPhotoUrl = formatImageUrl(rawEmpPhoto);
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const quickActions = [
    {
      title: 'كشف المناديب والأسطول',
      icon: 'people-outline',
      bg: isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe',
    },
    {
      title: 'تقارير المصروفات الشهرية',
      icon: 'document-text-outline',
      bg: isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7',
    },
    {
      title: 'مخالفات وبلاغات الحوادث',
      icon: 'shield-outline',
      bg: isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7',
    },
  ];

  return (
    <ModuleErrorBoundary moduleName="بوابة الإدارة" colors={colors}>
      <View style={[styles.container, { backgroundColor: 'transparent' }]}>
        <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: topInset + HOME_HEADER_HEIGHT + 16 },
          ]}
          showsVerticalScrollIndicator={false}
          onScroll={handleHomeScroll}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={loadData}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressViewOffset={topInset + HOME_HEADER_HEIGHT}
            />
          }
        >
          {/* Executive Stats Grid */}
          <View style={[styles.statsGrid, { flexDirection: rowDir }]}>
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View
                style={[
                  styles.statIconWrap,
                  { backgroundColor: isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe' },
                ]}
              >
                <Ionicons name="bicycle-outline" size={22} color={iconInk} />
              </View>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {branchStats.activeDelegates} / {branchStats.totalDelegates}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                المناديب النشطين
              </Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View
                style={[
                  styles.statIconWrap,
                  { backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7' },
                ]}
              >
                <Ionicons name="wallet-outline" size={22} color={iconInk} />
              </View>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {branchStats.custodyBalance.toLocaleString('en-US', { minimumFractionDigits: 0 })} ر.س
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                رصيد العهدة الحالي
              </Text>
            </View>
          </View>

          {/* Quick Actions */}
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign }]}>
            الإجراءات السريعة
          </Text>

          <View style={styles.actionsList}>
            {quickActions.map((act) => (
              <TouchableOpacity
                key={act.title}
                activeOpacity={0.78}
                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
                style={[
                  styles.actionRow,
                  { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir },
                ]}
              >
                <View style={[styles.actionIconBox, { backgroundColor: act.bg }]}>
                  <Ionicons name={act.icon as any} size={20} color={iconInk} />
                </View>
                <Text style={[styles.actionText, { color: colors.textPrimary, textAlign }]}>
                  {act.title}
                </Text>
                <Ionicons
                  name={isRTL ? 'chevron-back' : 'chevron-forward'}
                  size={18}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Collapsible Floating Header (Unified StatusBar + Header seamless Coinova gradient) */}
        <Animated.View
          style={[
            styles.headerAnimated,
            {
              height: topInset + HOME_HEADER_HEIGHT,
              paddingTop: topInset,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
          <Animated.View style={{ flex: 1, opacity: headerContentOpacity }}>
            <HomeHeader
              employee={employee}
              empPhotoUrl={empPhotoUrl}
              colors={colors}
              isRTL={isRTL}
              onPressProfile={() => setShowProfile(true)}
              onLongPressProfile={() => setShowProfile(true)}
              onPressNotifications={() => setShowNotificationsSheet(true)}
              unreadNotificationsCount={unreadNotifCount}
            />
          </Animated.View>
        </Animated.View>

        <NotificationsBottomSheet
          visible={showNotificationsSheet}
          employee={employee}
          portal="edara"
          onClose={() => setShowNotificationsSheet(false)}
          onUnreadCountChange={setUnreadNotifCount}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          lang="ar"
        />
      </View>
    </ModuleErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerAnimated: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    backgroundColor: 'transparent',
    elevation: 0,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 32, gap: 16 },
  statsGrid: { gap: 14 },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  statIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: { fontSize: 17, fontWeight: '900', marginBottom: 4 },
  statLabel: { fontSize: 12, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  actionsList: { gap: 12 },
  actionRow: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
  },
  actionIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { flex: 1, fontSize: 14, fontWeight: '700' },
});
