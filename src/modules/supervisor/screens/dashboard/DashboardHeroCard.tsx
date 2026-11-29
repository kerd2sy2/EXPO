import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { dashboardStyles as styles } from './dashboardStyles';
import { DashboardAnalytics } from './dashboardHelpers';

interface DashboardHeroCardProps {
  analyticsData: DashboardAnalytics;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onOpenFieldTracking: () => void;
}

export const DashboardHeroCard: React.FC<DashboardHeroCardProps> = ({
  analyticsData,
  colors,
  isDarkMode,
  isRTL,
  onOpenFieldTracking,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const rate = Math.min(100, Math.max(0, analyticsData.attendanceRate));
  const iconBg = isDarkMode ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#eef2f7';
  const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onOpenFieldTracking}
      style={[
        styles.heroCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={[styles.heroHeaderRow, { flexDirection: rowDir }]}>
        <View style={[styles.heroTitleGroup, { flexDirection: rowDir }]}>
          <View style={[styles.heroIconBox, { backgroundColor: iconBg }]}>
            <Ionicons name="pulse-outline" size={19} color={colors.primary} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
            متابعة الميدان
          </Text>
        </View>

        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 4 }}>
          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
            نسبة الحضور
          </Text>
          <Ionicons
            name={isRTL ? 'chevron-back' : 'chevron-forward'}
            size={16}
            color={colors.textSecondary}
          />
        </View>
      </View>

      <View
        style={[
          styles.heroMetricsSurface,
          {
            flexDirection: rowDir,
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
          },
        ]}
      >
        <View style={styles.heroStatItem}>
          <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>الإجمالي</Text>
          <Text style={[styles.heroStatVal, { color: colors.textPrimary }]}>
            {analyticsData.totalDrivers}
          </Text>
        </View>

        <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />

        <View style={styles.heroStatItem}>
          <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>الحضور</Text>
          <Text style={[styles.heroStatVal, { color: colors.primary }]}>
            {analyticsData.todayCount}
          </Text>
        </View>

        <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />

        <View style={styles.heroStatItem}>
          <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>نشط الآن</Text>
          <Text style={[styles.heroStatVal, { color: '#16a34a' }]}>
            {analyticsData.activeCount}
          </Text>
        </View>

        <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />

        <View style={styles.heroStatItem}>
          <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>أنهوا</Text>
          <Text style={[styles.heroStatVal, { color: colors.textPrimary }]}>
            {analyticsData.finishedCount}
          </Text>
        </View>
      </View>

      <View style={[styles.heroProgressRow, { flexDirection: rowDir }]}>
        <View style={[styles.progressBarTrack, { backgroundColor: trackBg }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${rate}%`,
                backgroundColor: rate >= 80 ? '#16a34a' : colors.primary,
              },
            ]}
          />
        </View>
        <Text
          style={[
            styles.heroPctText,
            { color: rate >= 80 ? '#16a34a' : colors.primary },
          ]}
        >
          {rate}%
        </Text>
      </View>
    </TouchableOpacity>
  );
};
