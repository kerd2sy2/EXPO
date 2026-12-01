import React, { useState, useEffect } from 'react';
import { Animated, View, Text, TouchableOpacity, Image, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';
import * as ImagePicker from 'expo-image-picker';
import { ThemeColors } from '../../../../types/delegate';
import { custodyService } from '../services/custodyApi';
import { formatImageUrl, updateMyAvatar } from '../../../../services/api';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { CoinovaHeaderBackdrop } from '../../../../components/common/CoinovaHeaderBackdrop';
import { AhdaProfileModals } from './ProfileModals';
import { ahdaProfileStyles as styles } from './profileStyles';
import { ProfilePortalSwitcherCard } from '../../../../components/navigation/ProfilePortalSwitcherCard';
import { UserModuleType } from '../../../../guards/RoleRouter';

interface AhdaProfileScreenProps {
  currentUser: any;
  colors: ThemeColors;
  isDarkMode: boolean;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  onBack: () => void;
  onLogout: () => void;
  onToggleTheme: () => void;
  themePreference?: 'system' | 'light' | 'dark';
  onSelectThemePreference?: (pref: 'system' | 'light' | 'dark') => void;
  onUpdateUser?: (updated: any) => void;
  topInset?: number;
  headerTranslateY?: Animated.Value;
  headerContentOpacity?: Animated.AnimatedInterpolation<number> | Animated.Value;
  onScroll?: (event: any) => void;
}

export const AhdaProfileScreen: React.FC<AhdaProfileScreenProps> = ({
  currentUser, colors, isDarkMode, activeModule, onSelectModule, onBack, onLogout,
  onToggleTheme, themePreference = 'light', onSelectThemePreference, onUpdateUser,
  topInset = 0, headerTranslateY, headerContentOpacity, onScroll,
}) => {
  const [, setCheckingUpdate] = useState(false);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [updateModalState, setUpdateModalState] = useState<'checking' | 'up_to_date' | 'available' | 'downloading'>('checking');
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showAvatarActionModal, setShowAvatarActionModal] = useState(false);
  const [showAvatarSuccessModal, setShowAvatarSuccessModal] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    const serverAvatar =
      currentUser?.avatar ||
      currentUser?.google_avatar ||
      currentUser?.personal_image ||
      null;
    setLocalAvatarUri(serverAvatar);
  }, [currentUser?.avatar, currentUser?.google_avatar, currentUser?.personal_image]);

  const userName = currentUser?.name || currentUser?.full_name || currentUser?.username || 'مسؤول العهدة';
  const rawAvatar =
    localAvatarUri ||
    currentUser?.avatar ||
    currentUser?.google_avatar ||
    currentUser?.personal_image ||
    currentUser?.photo ||
    currentUser?.image ||
    currentUser?.picture ||
    currentUser?.employee?.personal_image ||
    currentUser?.admin?.google_avatar ||
    null;
  const avatarUrl = formatImageUrl(rawAvatar);

  const handleCheckUpdates = async () => {
    setUpdateModalVisible(true);
    setUpdateModalState('checking');
    setCheckingUpdate(true);

    try {
      if (__DEV__) {
        await new Promise((res) => setTimeout(res, 800));
        setUpdateModalState('up_to_date');
        setCheckingUpdate(false);
        return;
      }

      const update = await Updates.checkForUpdateAsync();
      setUpdateModalState(update.isAvailable ? 'available' : 'up_to_date');
    } catch (err: any) {
      console.warn('Update check error:', err);
      setUpdateModalState('up_to_date');
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    let timer: any;
    if (updateModalVisible && updateModalState === 'up_to_date') {
      timer = setTimeout(() => {
        setUpdateModalVisible(false);
      }, 3500);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [updateModalVisible, updateModalState]);

  const handleApplyUpdateNow = async () => {
    try {
      setUpdateModalState('downloading');
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (err: any) {
      console.warn('Failed to apply update:', err);
      Alert.alert('تنبيه', 'تعذر استكمال تطبيق التحديث حالياً، يرجى المحاولة لاحقاً.');
      setUpdateModalVisible(false);
    }
  };

  const handlePickAvatar = async (type: 'camera' | 'library') => {
    setShowAvatarActionModal(false);
    try {
      let result: ImagePicker.ImagePickerResult;

      if (type === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('إذن الكاميرا مطلوب', 'يرجى منح إذن الوصول للكاميرا من إعدادات الهاتف لالتقاط الصورة.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('إذن الصور مطلوب', 'يرجى منح إذن الوصول لمعرض الصور لاختيار الصورة.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const pickedUri = result.assets[0].uri;
        setLocalAvatarUri(pickedUri);
        setUploadingAvatar(true);

        let finalAvatarUrl = pickedUri;
        try {
          const uploadedUrl = await custodyService.uploadInvoiceImage(pickedUri);
          if (uploadedUrl) {
            finalAvatarUrl = uploadedUrl;
          }
        } catch (uploadErr) {
          console.warn('Avatar upload to server failed, keeping local uri:', uploadErr);
        }

        await updateMyAvatar(finalAvatarUrl);

        const updatedUser = {
          ...currentUser,
          avatar: finalAvatarUrl,
          google_avatar: finalAvatarUrl,
          personal_image: finalAvatarUrl,
        };
        if (onUpdateUser) {
          onUpdateUser(updatedUser);
        }
        setShowAvatarSuccessModal(true);
      }
    } catch (err: any) {
      console.error('Error changing avatar:', err);
      Alert.alert('خطأ', 'فشل تغيير صورة الملف الشخصي، يرجى المحاولة مجدداً.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setShowAvatarActionModal(false);
    setLocalAvatarUri(null);
    await updateMyAvatar('');
    const updatedUser = {
      ...currentUser,
      avatar: null,
      google_avatar: null,
      personal_image: null,
    };
    if (onUpdateUser) {
      onUpdateUser(updatedUser);
    }
    Alert.alert('تم', 'تمت إزالة صورة الملف الشخصي.');
  };

  const currentThemeLabel =
    themePreference === 'dark' || isDarkMode ? 'الوضع الداكن' : 'الوضع الفاتح';

  const fgColor = isDarkMode ? '#f5f5f5' : '#212121';

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.scrollContent, { paddingTop: topInset + 72 + 12 }]}
        showsVerticalScrollIndicator={false}
      >
        <ModuleErrorBoundary moduleName="بطاقة الملف الشخصي">
          <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.profileAvatarSection}>
              <TouchableOpacity
                style={styles.avatarTouchable}
                onPress={() => setShowAvatarActionModal(true)}
                activeOpacity={0.85}
                disabled={uploadingAvatar}
              >
                <View
                  style={[
                    styles.profileAvatarRing,
                    {
                      borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.28)' : '#212121',
                      backgroundColor: 'transparent',
                    },
                  ]}
                >
                  <View style={[styles.profileAvatar, { backgroundColor: colors.primaryLight, borderColor: 'transparent' }]}>
                    {avatarUrl ? (
                      <Image source={{ uri: avatarUrl }} style={styles.profileAvatarImg} />
                    ) : (
                      <Ionicons name="person" size={44} color={fgColor} />
                    )}
                    {uploadingAvatar && (
                      <View style={styles.avatarLoadingOverlay}>
                        <ActivityIndicator size="small" color="#ffffff" />
                      </View>
                    )}
                  </View>
                </View>

                <View style={[styles.avatarEditBadge, { backgroundColor: isDarkMode ? '#27272a' : '#ffe8d9', borderColor: colors.card }]}>
                  <Ionicons name="camera" size={13} color={fgColor} />
                </View>
              </TouchableOpacity>

              <Text style={[styles.profileName, { color: colors.textPrimary }]}>{userName}</Text>

              <View style={styles.profileBadgesRow}>
                <View
                  style={[
                    styles.roleBadge,
                    {
                      backgroundColor: colors.primaryLight,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Ionicons name="shield-checkmark-outline" size={13} color={fgColor} />
                  <Text style={[styles.roleBadgeText, { color: fgColor }]}>
                    مسؤول العهدة المالية
                  </Text>
                </View>

                {currentUser?.branch?.name && (
                  <View
                    style={[
                      styles.branchBadge,
                      {
                        backgroundColor: colors.primaryLight,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons name="business-outline" size={12} color={colors.textSecondary} />
                    <Text style={[styles.branchBadgeText, { color: colors.textSecondary }]}>
                      {currentUser.branch.name}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </ModuleErrorBoundary>

        {activeModule && onSelectModule && (
          <ModuleErrorBoundary moduleName="التبديل بين البوابات">
            <ProfilePortalSwitcherCard
              employee={currentUser}
              activeModule={activeModule}
              onSelectModule={onSelectModule}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={true}
            />
          </ModuleErrorBoundary>
        )}

        <ModuleErrorBoundary moduleName="إعدادات التطبيق">
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.titleGroup}>
                <View style={[styles.sectionIconBadge, { backgroundColor: isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9' }]}>
                  <Ionicons name="options-outline" size={16} color={fgColor} />
                </View>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>إعدادات التطبيق والمظهر</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.settingRow, { borderBottomColor: colors.border }]}
              onPress={() => setShowThemeModal(true)}
              activeOpacity={0.7}
            >
              <View style={styles.settingRowRight}>
                <View
                  style={[
                    styles.settingIconBox,
                    {
                      backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7',
                      borderColor: 'transparent',
                    },
                  ]}
                >
                  <Ionicons
                    name={isDarkMode ? 'moon-outline' : 'sunny-outline'}
                    size={19}
                    color={fgColor}
                  />
                </View>
                <View style={{ alignItems: 'flex-start' }}>
                  <Text style={[styles.settingRowText, { color: colors.textPrimary }]}>مظهر التطبيق</Text>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                    تخصيص الوضع الفاتح أو الداكن
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
                <View
                  style={[
                    styles.pillTag,
                    {
                      backgroundColor: colors.primaryLight,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.pillTagText, { color: fgColor }]}>
                    {currentThemeLabel}
                  </Text>
                </View>
                <Ionicons name="chevron-back" size={16} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.settingRow, { borderBottomWidth: 0 }]}
              onPress={handleCheckUpdates}
              activeOpacity={0.7}
            >
              <View style={styles.settingRowRight}>
                <View
                  style={[
                    styles.settingIconBox,
                    {
                      backgroundColor: isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe',
                      borderColor: 'transparent',
                    },
                  ]}
                >
                  <Ionicons name="cloud-download-outline" size={19} color={fgColor} />
                </View>
                <View style={{ alignItems: 'flex-start' }}>
                  <Text style={[styles.settingRowText, { color: colors.textPrimary }]}>تحديث التطبيق السحابي</Text>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                    التحقق من وجود آخر المزايا والتحسينات
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
                <View
                  style={[
                    styles.pillTag,
                    {
                      backgroundColor: colors.primaryLight,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.pillTagText, { color: colors.textSecondary }]}>v3.0.0</Text>
                </View>
                <Ionicons name="chevron-back" size={16} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>
          </View>
        </ModuleErrorBoundary>

        <TouchableOpacity
          style={[
            styles.logoutCard,
            {
              backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
              borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.32)' : '#fecaca',
            },
          ]}
          onPress={() => setShowLogoutModal(true)}
          activeOpacity={0.82}
        >
          <View style={styles.logoutContentRow}>
            <View style={[styles.logoutIconCircle, { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.22)' : '#fee2e2' }]}>
              <Ionicons name="log-out-outline" size={20} color={fgColor} />
            </View>
            <View style={{ alignItems: 'flex-start', flex: 1 }}>
              <Text style={[styles.logoutTitle, { color: fgColor }]}>تسجيل الخروج من الحساب</Text>
              <Text style={[styles.logoutSub, { color: colors.textSecondary }]}>
                الخروج الآمن وإنهاء الجلسة الحالية
              </Text>
            </View>
            <Ionicons name="chevron-back" size={17} color={colors.textSecondary} />
          </View>
        </TouchableOpacity>

        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          جميع الحقوق محفوظة © {new Date().getFullYear()} AAMS Logistics
        </Text>
      </ScrollView>

      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 30,
          height: topInset + 72,
          paddingTop: topInset,
          backgroundColor: 'transparent',
          elevation: 0,
          transform: headerTranslateY ? [{ translateY: headerTranslateY }] : [],
        }}
      >
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <Animated.View style={{ flex: 1, opacity: headerContentOpacity ?? 1 }}>
          <View style={[styles.subPageHeaderRow, { backgroundColor: 'transparent', height: 72 }]}>
            <TouchableOpacity style={styles.headerBackBtn} onPress={onBack} activeOpacity={0.7}>
              <Ionicons name="arrow-forward" size={24} color={fgColor} />
            </TouchableOpacity>
            <View style={styles.subPageTitleContainer}>
              <Text style={[styles.subPageHeaderTitle, { color: fgColor }]}>الملف الشخصي</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>
        </Animated.View>
      </Animated.View>

      <AhdaProfileModals
        colors={colors}
        isDarkMode={isDarkMode}
        currentUser={currentUser}
        themePreference={themePreference}
        onToggleTheme={onToggleTheme}
        onSelectThemePreference={onSelectThemePreference}
        showThemeModal={showThemeModal}
        onCloseThemeModal={() => setShowThemeModal(false)}
        updateModalVisible={updateModalVisible}
        updateModalState={updateModalState}
        onCloseUpdateModal={() => setUpdateModalVisible(false)}
        onApplyUpdateNow={handleApplyUpdateNow}
        showAvatarActionModal={showAvatarActionModal}
        onCloseAvatarActionModal={() => setShowAvatarActionModal(false)}
        onPickAvatar={handlePickAvatar}
        onRemoveAvatar={handleRemoveAvatar}
        hasExistingAvatar={Boolean(avatarUrl || localAvatarUri)}
        showLogoutModal={showLogoutModal}
        onCloseLogoutModal={() => setShowLogoutModal(false)}
        onLogout={onLogout}
        showAvatarSuccessModal={showAvatarSuccessModal}
        onCloseAvatarSuccessModal={() => setShowAvatarSuccessModal(false)}
      />
    </View>
  );
};
