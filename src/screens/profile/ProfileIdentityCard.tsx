import React from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmployeeProfile, Language, ThemeColors } from '../../types/delegate';
import { VerifiedBadgeLottie } from '../../components/common/VerifiedBadgeLottie';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { formatBranchName } from '../../utils/branchUtils';
import { getAddNamePromptForLang, getDisplayNameForLang } from '../../utils/localizedNameHelper';
import { profileScreenStyles as styles } from './profileScreenStyles';

interface ProfileIdentityCardProps {
  employee: EmployeeProfile;
  empPhotoUrl: string | null;
  uploadingPhoto?: boolean;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onChangePhoto: () => void;
  onOpenAddName: () => void;
}

export const ProfileIdentityCard: React.FC<ProfileIdentityCardProps> = React.memo(({
  employee,
  empPhotoUrl,
  uploadingPhoto = false,
  lang,
  colors,
  isDarkMode,
  isRTL,
  onChangePhoto,
  onOpenAddName,
}) => {
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const cameraBg = isDarkMode ? '#27272a' : '#ffe8d9';
  const localizedDisplay = getDisplayNameForLang(employee, lang);
  const needsLocalized = lang !== 'ar' && !localizedDisplay;

  return (
    <ModuleErrorBoundary moduleName="بطاقة الملف الشخصي" colors={colors}>
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: 16 }]}>
        <View style={[styles.profileHeroRow, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 0 }]}>
          <View style={{ position: 'relative' }}>
            <View
              style={[
                styles.profileAvatar,
                {
                  backgroundColor: colors.primaryLight,
                  borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.28)' : '#212121',
                },
              ]}
            >
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color={iconInk} />
              ) : empPhotoUrl ? (
                <Image source={{ uri: empPhotoUrl }} style={styles.profileAvatarImg} />
              ) : (
                <Ionicons name="person" size={34} color={iconInk} />
              )}
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={uploadingPhoto}
              onPress={onChangePhoto}
              style={{
                position: 'absolute',
                bottom: -2,
                right: -2,
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: cameraBg,
                borderWidth: 2,
                borderColor: colors.card,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Ionicons name="camera" size={13} color={iconInk} />
            </TouchableOpacity>
          </View>

          <View style={[styles.profileHeroMeta, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            {needsLocalized ? (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onOpenAddName}
                style={[
                  styles.addPhoneBadgeBtn,
                  {
                    backgroundColor: colors.primaryLight,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Ionicons name="create-outline" size={14} color={iconInk} />
                <Text style={{ color: iconInk, fontSize: 12, fontWeight: '800' }} numberOfLines={1}>
                  {getAddNamePromptForLang(lang)}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={lang !== 'ar' ? 0.7 : 1}
                disabled={lang === 'ar'}
                onPress={onOpenAddName}
                style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  gap: 4,
                  maxWidth: '100%',
                }}
              >
                <Text
                  style={[
                    styles.profileName,
                    { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left', flexShrink: 1 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {localizedDisplay}
                </Text>
                {Boolean(employee?.is_verified) && (
                  <View style={{ justifyContent: 'center', alignItems: 'center', marginTop: 1 }}>
                    <VerifiedBadgeLottie size={18} staticBadge />
                  </View>
                )}
              </TouchableOpacity>
            )}

            {employee.branch_name ? (
              <View
                style={[
                  styles.profileRolePill,
                  {
                    backgroundColor: colors.primaryLight,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignSelf: isRTL ? 'flex-end' : 'flex-start',
                  },
                ]}
              >
                <Text style={[styles.profileRoleText, { color: iconInk }]}>
                  {formatBranchName(employee.branch_name, lang)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </ModuleErrorBoundary>
  );
});
