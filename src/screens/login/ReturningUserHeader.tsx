import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../types/delegate';
import { ReturningUserPreview } from '../../services/api/returningUserStorage';
import { VerifiedBadgeLottie } from '../../components/common/VerifiedBadgeLottie';

export interface ReturningUserHeaderProps {
  user: ReturningUserPreview;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
  onSwitchAccount: () => void;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
};

const resolveDisplayName = (user: ReturningUserPreview, lang: Language): string => {
  if (user.localizedNames) {
    try {
      const parsed = JSON.parse(user.localizedNames);
      const localized = parsed?.[lang];
      if (typeof localized === 'string' && localized.trim()) {
        return localized.trim();
      }
    } catch {
      // fallback to default displayName
    }
  }
  return user.displayName;
};

export const ReturningUserHeader: React.FC<ReturningUserHeaderProps> = React.memo(({
  user,
  colors,
  isDarkMode,
  isRTL,
  lang,
  onSwitchAccount,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const displayName = useMemo(() => resolveDisplayName(user, lang), [user, lang]);
  const initials = useMemo(() => getInitials(displayName), [displayName]);

  const welcomeLabel =
    lang === 'en'
      ? 'Welcome back'
      : lang === 'ur'
        ? 'خوش آمدید'
        : lang === 'bn'
          ? 'আবার স্বাগতম'
          : 'مرحباً بعودتك';

  const switchLabel =
    lang === 'en'
      ? 'Switch Account'
      : lang === 'ur'
        ? 'اکاؤنٹ تبدیل کریں'
        : lang === 'bn'
          ? 'অ্যাকাউন্ট পরিবর্তন করুন'
          : 'تبديل الحساب';

  const showImage = Boolean(user.avatarUrl) && !avatarFailed;
  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.avatarRing,
          {
            borderColor: isDarkMode ? 'rgba(255, 141, 76, 0.35)' : 'rgba(225, 82, 0, 0.25)',
            backgroundColor: isDarkMode ? 'rgba(255, 141, 76, 0.14)' : '#FFF1E6',
          },
        ]}
      >
        {showImage ? (
          <Image
            source={{ uri: user.avatarUrl }}
            style={styles.avatarImage}
            resizeMode="cover"
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <Text style={[styles.initialsText, { color: isDarkMode ? '#F5F5F5' : '#212121' }]}>
            {initials}
          </Text>
        )}
      </View>

      <Text style={[styles.welcomeText, { color: colors.textSecondary }]}>{welcomeLabel}</Text>

      <View style={[styles.nameRow, { flexDirection: rowDir }]}>
        <Text
          style={[styles.displayName, { color: colors.textPrimary }]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {displayName}
        </Text>
        {user.isVerified ? <VerifiedBadgeLottie size={18} staticBadge /> : null}
      </View>

      <TouchableOpacity
        onPress={onSwitchAccount}
        activeOpacity={0.75}
        style={[
          styles.switchBtn,
          {
            backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
            borderColor: colors.border,
            flexDirection: rowDir,
          },
        ]}
        hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
      >
        <Ionicons
          name="swap-horizontal-outline"
          size={14}
          color={isDarkMode ? '#F5F5F5' : '#212121'}
        />
        <Text style={[styles.switchBtnText, { color: colors.textSecondary }]}>{switchLabel}</Text>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 18,
  },
  avatarRing: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 10,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  initialsText: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  welcomeText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 3,
  },
  nameRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  displayName: {
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },
  switchBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  switchBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
