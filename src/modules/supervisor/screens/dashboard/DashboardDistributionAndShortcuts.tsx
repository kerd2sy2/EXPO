import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { dashboardStyles as styles } from './dashboardStyles';
import { DashboardAnalytics } from './dashboardHelpers';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

export interface DashboardShortcutItem {
  title: string;
  sub: string;
  icon: string;
  color: string;
  badgeCount?: number;
  onPress: () => void;
}

interface DashboardDistributionAndShortcutsProps {
  analyticsData: DashboardAnalytics;
  shortcuts: DashboardShortcutItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onOpenOperationVideosModal?: () => void;
  onOpenOhdaApp?: () => void;
  onOpenPlatformDelegates?: (platformKey: 'ALL' | 'keeta' | 'ninja' | 'hungerstation' | 'unassigned') => void;
  hasCustody: boolean;
}

export const DashboardDistributionAndShortcuts: React.FC<DashboardDistributionAndShortcutsProps> = ({
  shortcuts,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  return (
    <>
      <Text style={[styles.sectionHeader, { color: colors.textSecondary, textAlign }]}>
        الوصول السريع
      </Text>

      {shortcuts.map((item, idx) => {
        const isHeroAction = idx === 0;
        const iconBg = isHeroAction
          ? 'rgba(255, 255, 255, 0.22)'
          : isDarkMode
            ? item.color + '29'
            : item.color + '1f';
        const iconColor = isHeroAction ? '#ffffff' : (isDarkMode ? '#f5f5f5' : '#212121');

        return (
          <TouchableOpacity
            key={item.title}
            style={[
              styles.actionCard,
              isHeroAction
                ? [AAMS_BUTTON_GRADIENT, { borderColor: 'rgba(255, 141, 76, 0.45)' }]
                : { backgroundColor: colors.card, borderColor: colors.border },
              {
                flexDirection: rowDir,
                marginBottom: idx === shortcuts.length - 1 ? 0 : 14,
              },
            ]}
            onPress={item.onPress}
            activeOpacity={isHeroAction ? 0.88 : 0.78}
          >
            <View style={[styles.actionIconCircle, { backgroundColor: iconBg }]}>
              <Ionicons name={item.icon as any} size={20} color={iconColor} />
            </View>

            <View style={styles.actionTextCol}>
              <Text
                style={[
                  styles.actionTitle,
                  {
                    color: isHeroAction ? '#ffffff' : colors.textPrimary,
                    fontWeight: isHeroAction ? '800' : '700',
                    textAlign,
                  },
                ]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <Text
                style={[
                  styles.actionSub,
                  {
                    color: isHeroAction ? 'rgba(255, 255, 255, 0.88)' : colors.textSecondary,
                    textAlign,
                  },
                ]}
                numberOfLines={1}
              >
                {item.sub}
              </Text>
            </View>

            {Boolean(item.badgeCount && item.badgeCount > 0) && (
              <View
                style={[
                  styles.actionBadge,
                  { backgroundColor: isHeroAction ? 'rgba(255, 255, 255, 0.22)' : item.color + '20' },
                ]}
              >
                <Text style={[styles.actionBadgeText, { color: isHeroAction ? '#ffffff' : item.color }]}>
                  {item.badgeCount}
                </Text>
              </View>
            )}

            <Ionicons
              name={isRTL ? 'chevron-back' : 'chevron-forward'}
              size={isHeroAction ? 20 : 18}
              color={isHeroAction ? '#ffffff' : colors.textSecondary}
            />
          </TouchableOpacity>
        );
      })}
    </>
  );
};
