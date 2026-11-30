import React from 'react';
import { Animated, View, Text, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmployeeProfile, ThemeColors } from '../../types/delegate';
import { formatImageUrl } from '../../services/api';
import { UserModuleType } from '../../guards/RoleRouter';
import { ProfilePortalSwitcherCard } from '../../components/navigation/ProfilePortalSwitcherCard';
import { CoinovaHeaderBackdrop, CoinovaAmbientScrollWash } from '../../components/common/CoinovaHeaderBackdrop';
import { useCollapsibleHomeHeader, HOME_HEADER_HEIGHT } from '../../hooks/app/useCollapsibleHomeHeader';

export interface EdaraProfileViewProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  topInset: number;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onBack: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export const EdaraProfileView: React.FC<EdaraProfileViewProps> = ({
  employee,
  colors,
  isDarkMode,
  isRTL,
  topInset,
  activeModule,
  onSelectModule,
  onBack,
  onToggleTheme,
  onLogout,
}) => {
  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader('profile');
  const rawAvatar = employee?.personal_image || (employee as any)?.avatar || (employee as any)?.google_avatar || null;
  const avatarUrl = formatImageUrl(rawAvatar);
  const displayName = employee?.name || 'مدير النظام';
  const initials = displayName.trim().slice(0, 2);
  const fgColor = isDarkMode ? '#f5f5f5' : '#212121';
  const avatarBorder = isDarkMode ? 'rgba(255, 255, 255, 0.28)' : '#212121';

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topInset + HOME_HEADER_HEIGHT + 16 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={handleHomeScroll}
        scrollEventThrottle={16}
      >
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View
            style={[
              styles.avatarCircle,
              {
                backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#f4f4f5',
                borderColor: avatarBorder,
              },
            ]}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImg} resizeMode="cover" />
            ) : (
              <Text style={[styles.avatarInitials, { color: fgColor }]}>{initials}</Text>
            )}
          </View>
          <Text style={[styles.userName, { color: colors.textPrimary }]}>{displayName}</Text>
          <View style={[styles.roleBadge, { backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#f4f4f5' }]}>
            <Ionicons name="business-outline" size={13} color={fgColor} />
            <Text style={[styles.roleText, { color: fgColor }]}>الإدارة العامة</Text>
          </View>
          {Boolean(employee?.branch_name) && (
            <Text style={[styles.branchText, { color: colors.textSecondary }]}>
              {employee.branch_name}
            </Text>
          )}
        </View>

        {activeModule && onSelectModule && (
          <ProfilePortalSwitcherCard
            employee={employee}
            activeModule={activeModule}
            onSelectModule={onSelectModule}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
        )}

        <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TouchableOpacity
            onPress={onToggleTheme}
            activeOpacity={0.75}
            style={[styles.settingRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
          >
            <View style={[styles.settingLeft, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View
                style={[
                  styles.settingIconBox,
                  { backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7' },
                ]}
              >
                <Ionicons name={isDarkMode ? 'sunny-outline' : 'moon-outline'} size={18} color={fgColor} />
              </View>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                {isDarkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
              </Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={onLogout}
          activeOpacity={0.8}
          style={[
            styles.logoutBtn,
            {
              backgroundColor: isDarkMode ? '#1f1414' : '#fef2f2',
              borderColor: isDarkMode ? '#450a0a' : '#fecaca',
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <Ionicons name="log-out-outline" size={20} color="#ef4444" />
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </TouchableOpacity>

        <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, opacity: 0.7 }}>
            الإصدار 3.0.2
          </Text>
        </View>
      </ScrollView>

      {/* Collapsible Floating Sub-Page Header */}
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
        <Animated.View
          style={[
            styles.topHeader,
            {
              height: HOME_HEADER_HEIGHT,
              flexDirection: isRTL ? 'row-reverse' : 'row',
              opacity: headerContentOpacity,
            },
          ]}
        >
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            activeOpacity={0.75}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={24} color={fgColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: fgColor }]}>الملف الشخصي</Text>
          <View style={styles.headerSpacer} />
        </Animated.View>
      </Animated.View>
    </View>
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
  topHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSpacer: { width: 40 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },
  profileCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 10,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarInitials: { fontSize: 24, fontWeight: '800' },
  userName: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 4,
  },
  roleText: { fontSize: 12.5, fontWeight: '700' },
  branchText: { fontSize: 12.5, marginTop: 4 },
  settingsCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  settingRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  settingLeft: { alignItems: 'center', gap: 10 },
  settingIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: { fontSize: 14.5, fontWeight: '600' },
  logoutBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#ef4444' },
});
