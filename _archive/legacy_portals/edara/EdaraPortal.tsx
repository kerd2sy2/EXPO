import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { EmployeeProfile, ThemeColors, AppPortalType } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/ModuleErrorBoundary';
import { apiRequest } from '../../services/api';
import { custodyService } from '../../services/custodyService';

interface EdaraPortalProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onLogout: () => void;
  onToggleTheme: () => void;
  onSwitchPortal: (portal: AppPortalType) => void;
}

export const EdaraPortal: React.FC<EdaraPortalProps> = ({
  employee,
  colors,
  isDarkMode,
  isRTL,
  onLogout,
  onToggleTheme,
  onSwitchPortal,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [branchStats, setBranchStats] = useState({
    activeDelegates: 0,
    totalDelegates: 0,
    todayOrders: 0,
    custodyBalance: 0,
  });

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
    } catch (e) {
      console.warn('[EdaraPortal] Error loading stats:', e);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePortalSwitch = (portal: AppPortalType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onSwitchPortal(portal);
  };

  return (
    <ModuleErrorBoundary moduleName="بوابة الإدارة والقيادة" colors={colors}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.bg }]}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} colors={[colors.primary]} />}
      >
        {/* Welcome Header */}
        <View
          style={[
            styles.welcomeCard,
            {
              backgroundColor: isDarkMode ? 'rgba(30, 41, 59, 0.7)' : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.welcomeRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={styles.welcomeTextGroup}>
              <Text style={[styles.welcomeSubTitle, { color: colors.textSecondary }]}>
                {isRTL ? 'لوحة القيادة والمتابعة المركزية' : 'Executive Dashboard'}
              </Text>
              <Text style={[styles.welcomeTitle, { color: colors.textPrimary }]}>
                {employee?.name || 'المدير العام'}
              </Text>
              <View style={[styles.roleBadge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.roleBadgeText, { color: colors.primary }]}>
                  {employee?.branch_name || 'إدارة الفروع العامة'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onToggleTheme}
              style={[styles.iconButton, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}
            >
              <Ionicons name={isDarkMode ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Portal Jump Cards */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
          {isRTL ? 'الانتقال المباشر للبوابات التشغيلية' : 'Direct Portal Navigation'}
        </Text>

        <View style={styles.portalsGrid}>
          {/* Supervision Portal Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handlePortalSwitch('eshraf')}
            style={[
              styles.portalCard,
              {
                backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#FFFFFF',
                borderColor: '#ea580c',
                borderLeftWidth: 4,
              },
            ]}
          >
            <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.cardIconBox, { backgroundColor: 'rgba(234, 88, 12, 0.12)' }]}>
                <Ionicons name="shield-checkmark" size={24} color="#ea580c" />
              </View>
              <View style={{ flex: 1, marginHorizontal: 10, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>بوابة الإشراف الميداني</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                  متابعة المناديب، فحص الدبابات، واعتماد الشيفتات
                </Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          {/* Custody Portal Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handlePortalSwitch('custody')}
            style={[
              styles.portalCard,
              {
                backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#FFFFFF',
                borderColor: '#f97316',
                borderLeftWidth: 4,
              },
            ]}
          >
            <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.cardIconBox, { backgroundColor: 'rgba(249, 115, 22, 0.12)' }]}>
                <Ionicons name="wallet" size={24} color="#f97316" />
              </View>
              <View style={{ flex: 1, marginHorizontal: 10, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>بوابة العهدة المالية</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                  إدارة المصروفات اليومية، الفواتير، وتقارير PDF
                </Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          {/* Delegate Test Mode Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handlePortalSwitch('delegate')}
            style={[
              styles.portalCard,
              {
                backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#FFFFFF',
                borderColor: '#c2410c',
                borderLeftWidth: 4,
              },
            ]}
          >
            <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.cardIconBox, { backgroundColor: 'rgba(194, 65, 12, 0.12)' }]}>
                <Ionicons name="bicycle" size={24} color="#c2410c" />
              </View>
              <View style={{ flex: 1, marginHorizontal: 10, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>واجهة المندوب (وضع المحاكاة)</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                  تجربة التطبيق الميداني كما يراه المندوب تماماً
                </Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Live KPI Indicators */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
          {isRTL ? 'مؤشرات الأداء اللحظية' : 'Real-time Branch KPI'}
        </Text>

        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, { backgroundColor: isDarkMode ? '#1e293b' : '#FFFFFF', borderColor: colors.border }]}>
            <Ionicons name="people" size={24} color="#ea580c" />
            <Text style={[styles.kpiVal, { color: colors.textPrimary }]}>{branchStats.activeDelegates}</Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>المناديب على رأس العمل</Text>
          </View>

          <View style={[styles.kpiCard, { backgroundColor: isDarkMode ? '#1e293b' : '#FFFFFF', borderColor: colors.border }]}>
            <Ionicons name="card" size={24} color="#f97316" />
            <Text style={[styles.kpiVal, { color: colors.textPrimary }]}>{branchStats.custodyBalance.toFixed(0)} ر.س</Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>رصيد العهدة المتوفر</Text>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onLogout}
          style={[styles.logoutBtn, { borderColor: colors.errorText }]}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.errorText} style={{ marginHorizontal: 8 }} />
          <Text style={[styles.logoutText, { color: colors.errorText }]}>تسجيل الخروج من الحساب</Text>
        </TouchableOpacity>
      </ScrollView>
    </ModuleErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 40 },
  welcomeCard: { padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 16 },
  welcomeRow: { alignItems: 'center', justifyContent: 'space-between' },
  welcomeTextGroup: { flex: 1 },
  welcomeSubTitle: { fontSize: 13, marginBottom: 4 },
  welcomeTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  roleBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  roleBadgeText: { fontSize: 12, fontWeight: '700' },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginVertical: 12 },
  portalsGrid: { gap: 12, marginBottom: 16 },
  portalCard: { padding: 16, borderRadius: 16, borderWidth: 1 },
  cardHeader: { alignItems: 'center' },
  cardIconBox: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 3 },
  cardDesc: { fontSize: 12, lineHeight: 18 },
  kpiGrid: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  kpiCard: { flex: 1, padding: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
  kpiVal: { fontSize: 20, fontWeight: '800', marginVertical: 6 },
  kpiLabel: { fontSize: 12, textAlign: 'center' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 14, borderWidth: 1 },
  logoutText: { fontSize: 14, fontWeight: '700' },
});
