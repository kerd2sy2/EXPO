import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VerifiedBadgeLottie } from './common/VerifiedBadgeLottie';
import { EmployeeProfile, Language, ThemeColors } from '../types/delegate';
import { formatBranchName } from '../utils/branchUtils';
import { getAddNamePromptForLang, getDisplayNameForLang } from '../utils/localizedNameHelper';
import { getActiveBranchId, getActiveBranchName } from '../services/api';

const KNOWN_BRANCH_NAMES: Record<string, string> = {
  '0b52c83c-4a37-4950-8040-fcb00fa718b3': 'الفرع الأول',
  '33b1e65f-074c-4c51-af38-32e13c1fb9a6': 'الفرع الثاني',
};

const resolveHeaderBranchName = (employee: EmployeeProfile, explicitBranch?: string | null): string => {
  const empAny = employee as any;
  const direct =
    explicitBranch ||
    employee.branch_name ||
    empAny?.branch?.name ||
    empAny?.branches?.[0]?.name ||
    getActiveBranchName();
  if (direct && typeof direct === 'string' && direct.trim()) {
    return direct.trim();
  }
  const branchId =
    employee.branch_id ||
    empAny?.admin?.branch_id ||
    empAny?.employee?.branch_id ||
    getActiveBranchId();
  if (branchId && KNOWN_BRANCH_NAMES[branchId]) {
    return KNOWN_BRANCH_NAMES[branchId];
  }
  return '';
};

export interface HomeHeaderProps {
  employee: EmployeeProfile;
  empPhotoUrl: string | null;
  branchName?: string | null;
  colors: ThemeColors;
  isRTL: boolean;
  lang?: Language;
  onPressProfile: () => void;
  onPressAddLocalizedName?: () => void;
  onPressQr?: () => void;
  onPressQuickMenu?: () => void;
  onPressNotifications?: () => void;
  unreadNotificationsCount?: number;
}

const getFirstAndLastName = (fullName?: string | null): string => {
  if (!fullName || typeof fullName !== 'string') return '';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  return `${parts[0]} ${parts[parts.length - 1]}`;
};

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  employee,
  empPhotoUrl,
  branchName,
  colors,
  isRTL,
  lang = 'ar',
  onPressProfile,
  onPressAddLocalizedName,
  onPressQuickMenu,
  onPressNotifications,
  unreadNotificationsCount = 0,
}) => {
  const rawDisplayName = getDisplayNameForLang(employee, lang);
  const displayName = getFirstAndLastName(rawDisplayName);
  const needsLocalizedName = lang !== 'ar' && !rawDisplayName;
  const addNamePrompt = getAddNamePromptForLang(lang);
  const resolvedBranch = resolveHeaderBranchName(employee, branchName);
  const branchLabel = resolvedBranch ? formatBranchName(resolvedBranch, lang) : '';

  const isDark = colors.bg === '#000000' || colors.bg === '#09090b' || colors.bg === '#0b1120';
  const fgColor = isDark ? '#f5f5f5' : '#212121';
  const subFgColor = isDark ? 'rgba(255, 255, 255, 0.72)' : '#6b7280';
  const floatingBtnBg = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.88)';
  const nameFontSize = needsLocalizedName
    ? 14
    : displayName.length > 22
      ? 13.5
      : displayName.length > 16
        ? 14.5
        : 16;
  const badgeSize = Math.round(nameFontSize);

  return (
    <View
      style={[
        styles.headerContainer,
        {
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
      ]}
    >
      <View style={[styles.headerUserInfo, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <TouchableOpacity
          onPress={onPressProfile}
          activeOpacity={0.82}
          style={[
            styles.headerAvatar,
            {
              backgroundColor: floatingBtnBg,
              borderColor: isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(33, 33, 33, 0.16)',
            },
          ]}
        >
          {empPhotoUrl ? (
            <Image source={{ uri: empPhotoUrl }} style={styles.headerAvatarImg} />
          ) : (
            <Ionicons name="person" size={20} color={fgColor} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.headerUserText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}
          onPress={needsLocalizedName && onPressAddLocalizedName ? onPressAddLocalizedName : onPressProfile}
          activeOpacity={0.8}
        >
          <View style={[styles.headerNameRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            {needsLocalizedName && (
              <Ionicons name="create-outline" size={13} color={colors.primary} />
            )}
            <Text
              style={[
                styles.headerUserName,
                {
                  color: needsLocalizedName ? colors.primary : fgColor,
                  textAlign: isRTL ? 'right' : 'left',
                  fontSize: nameFontSize,
                  lineHeight: Math.round(nameFontSize * 1.32),
                  flexShrink: 1,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.65}
              ellipsizeMode="clip"
            >
              {needsLocalizedName ? addNamePrompt : displayName}
            </Text>
            {Boolean(employee?.is_verified) && !needsLocalizedName && (
              <View style={styles.verifiedWrap}>
                <VerifiedBadgeLottie size={badgeSize} />
              </View>
            )}
          </View>

          {branchLabel ? (
            <Text
              style={[
                styles.headerBranchText,
                { color: subFgColor, textAlign: isRTL ? 'right' : 'left' },
              ]}
              numberOfLines={1}
            >
              {branchLabel}
            </Text>
          ) : null}
        </TouchableOpacity>
      </View>

      <View style={[styles.headerActions, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {onPressQuickMenu && (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={onPressQuickMenu}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
          >
            <Ionicons name="grid-outline" size={23} color={fgColor} />
          </TouchableOpacity>
        )}
        {onPressNotifications && (
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={onPressNotifications}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
          >
            <View style={{ position: 'relative' }}>
              <Ionicons name="notifications-outline" size={23} color={fgColor} />
              {unreadNotificationsCount > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    height: 72,
    borderBottomWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerUserInfo: {
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  headerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  headerUserText: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  headerNameRow: {
    alignItems: 'center',
    gap: 2,
    maxWidth: '100%',
  },
  headerUserName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  verifiedWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  headerBranchRow: {
    alignItems: 'center',
    gap: 4,
  },
  headerBranchText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    includeFontPadding: false,
  },
  headerActions: {
    alignItems: 'center',
    gap: 8,
  },
  headerActionBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'transparent',
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: -5,
    right: -6,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#dc2626',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
});
