import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { EmployeeProfile, ThemeColors } from '../../types/delegate';
import { resolveUserRoles, UserModuleType } from '../../guards/RoleRouter';

export interface ProfilePortalSwitcherCardProps {
  employee: EmployeeProfile | null | undefined;
  activeModule: UserModuleType;
  onSelectModule: (mod: UserModuleType) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL?: boolean;
}

interface PortalMeta {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
}

const PORTAL_META: Record<UserModuleType, PortalMeta> = {
  mandob: { label: 'المناديب', icon: 'bicycle', accent: '#ea580c' },
  supervisor: { label: 'الإشراف', icon: 'shield-checkmark', accent: '#ea580c' },
  edara: { label: 'الإدارة', icon: 'business', accent: '#ea580c' },
};

export const ProfilePortalSwitcherCard: React.FC<ProfilePortalSwitcherCardProps> = React.memo(({
  employee,
  activeModule,
  onSelectModule,
  colors,
  isDarkMode,
  isRTL = true,
}) => {
  const resolution = resolveUserRoles(employee);
  if (!resolution.isMultiRole) {
    return null;
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <View style={[styles.iconBadge, { backgroundColor: isDarkMode ? 'rgba(249, 115, 22, 0.16)' : '#fff7ed' }]}>
          <Ionicons name="apps" size={17} color="#ea580c" />
        </View>
        <View style={[styles.headerTextWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>التبديل بين البوابات</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>الصلاحيات المتاحة لحسابك</Text>
        </View>
      </View>

      <View style={[styles.grid, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {resolution.availableModules.map((mod) => {
          const meta = PORTAL_META[mod];
          const isActive = activeModule === mod;
          return (
            <TouchableOpacity
              key={mod}
              activeOpacity={0.78}
              onPress={() => {
                if (!isActive) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onSelectModule(mod);
                }
              }}
              style={[
                styles.tile,
                {
                  backgroundColor: isActive
                    ? isDarkMode
                      ? `${meta.accent}24`
                      : `${meta.accent}14`
                    : isDarkMode
                      ? '#0f172a'
                      : '#f8fafc',
                  borderColor: isActive ? meta.accent : colors.border,
                },
              ]}
            >
              <View style={[styles.tileTopRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View
                  style={[
                    styles.tileIconWrap,
                    { backgroundColor: isActive ? meta.accent : isDarkMode ? '#1e293b' : '#e2e8f0' },
                  ]}
                >
                  <Ionicons
                    name={meta.icon}
                    size={16}
                    color={isActive ? '#ffffff' : colors.textSecondary}
                  />
                </View>
                {isActive && (
                  <Ionicons name="checkmark-circle" size={18} color={meta.accent} />
                )}
              </View>
              <Text
                style={[
                  styles.tileLabel,
                  {
                    color: isActive ? meta.accent : colors.textPrimary,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              >
                {meta.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  headerRow: {
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  grid: {
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
    gap: 8,
  },
  tileTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tileIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});
