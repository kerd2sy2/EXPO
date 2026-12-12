import React from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet, I18nManager, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { profileScreenStyles as styles } from './profileScreenStyles';

interface ProfileSettingsCardProps {
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  biometricsAvailable: boolean;
  biometricsOn: boolean;
  onOpenLangModal: () => void;
  onToggleTheme?: () => void;
  onToggleBiometrics: (val: boolean) => void;
  onOpenNotificationSettings?: () => void;
  onOpenPasswordModal: () => void;
  onCheckForUpdates: () => void;
  onLogout: () => void;
}

export const ProfileSettingsCard: React.FC<ProfileSettingsCardProps> = React.memo(({
  lang,
  colors,
  isDarkMode,
  isRTL,
  t,
  biometricsAvailable,
  biometricsOn,
  onOpenLangModal,
  onToggleTheme,
  onToggleBiometrics,
  onOpenNotificationSettings,
  onOpenPasswordModal,
  onCheckForUpdates,
  onLogout,
}) => {
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.035)' : '#f8f9fa';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';
  const orangeTint = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';
  const amberTint = isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7';
  const greenTint = isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7';
  const blueTint = isDarkMode ? 'rgba(59, 130, 246, 0.16)' : '#dbeafe';
  const purpleTint = isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#ede9fe';
  const redTint = isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2';
  const redBorder = isDarkMode ? 'rgba(239, 68, 68, 0.32)' : '#fecaca';

  const langLabel = lang === 'ar' ? 'العربية' : lang === 'en' ? 'English' : lang === 'bn' ? 'বাংলা' : 'اردو';
  const isRtlLang = lang === 'ar' || lang === 'ur' || isRTL;
  const switchFlipStyle = isRtlLang !== I18nManager.isRTL ? localStyles.rtlSwitch : undefined;

  return (
    <ModuleErrorBoundary moduleName="إعدادات التطبيق" colors={colors}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: 14 }]}>
        <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 12 }]}>
          <View style={[styles.titleGroup, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={[styles.infoIconBox, { backgroundColor: orangeTint }]}>
              <Ionicons name="settings-outline" size={17} color={iconInk} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t.appSettings}</Text>
          </View>
        </View>

        <View style={[localStyles.groupSurface, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
          {/* Language */}
          <TouchableOpacity
            style={[localStyles.row, { borderBottomColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}
            onPress={onOpenLangModal}
            activeOpacity={0.75}
          >
            <View style={[localStyles.rowMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[localStyles.iconBox, { backgroundColor: blueTint }]}>
                <Ionicons name="globe-outline" size={18} color={iconInk} />
              </View>
              <Text style={[localStyles.rowTitle, { color: colors.textPrimary }]}>{t.language}</Text>
            </View>
            <View style={[localStyles.rowEnd, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[localStyles.pill, { backgroundColor: colors.primaryLight }]}>
                <Text style={[localStyles.pillTxt, { color: colors.textPrimary }]}>{langLabel}</Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          {/* Theme */}
          {onToggleTheme && (
            <View style={[localStyles.row, { borderBottomColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[localStyles.rowMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[localStyles.iconBox, { backgroundColor: amberTint }]}>
                  <Ionicons name={isDarkMode ? 'moon-outline' : 'sunny-outline'} size={18} color={iconInk} />
                </View>
                <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[localStyles.rowTitle, { color: colors.textPrimary }]}>
                    {t.appTheme || (isRTL ? 'مظهر التطبيق' : 'App Theme')}
                  </Text>
                  <Text style={[localStyles.rowSub, { color: colors.textSecondary }]}>
                    {isDarkMode ? t.darkMode || 'الوضع المظلم' : t.lightMode || 'الوضع الفاتح'}
                  </Text>
                </View>
              </View>
              <Switch
                value={isDarkMode}
                onValueChange={onToggleTheme}
                trackColor={{ false: '#cbd5e1', true: '#e15200' }}
                thumbColor="#ffffff"
                style={switchFlipStyle}
              />
            </View>
          )}

          {/* Biometrics */}
          {biometricsAvailable && (
            <View style={[localStyles.row, { borderBottomColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[localStyles.rowMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[localStyles.iconBox, { backgroundColor: greenTint }]}>
                  <Ionicons name="finger-print" size={18} color={iconInk} />
                </View>
                <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[localStyles.rowTitle, { color: colors.textPrimary }]}>
                    {t.biometricLogin || 'تسجيل الدخول بالبصمة'}
                  </Text>
                  <Text style={[localStyles.rowSub, { color: colors.textSecondary }]}>
                    {t.biometricLoginSub || 'بصمة الإصبع أو الوجه'}
                  </Text>
                </View>
              </View>
              <Switch
                value={biometricsOn}
                onValueChange={onToggleBiometrics}
                trackColor={{ false: '#cbd5e1', true: '#10b981' }}
                thumbColor="#ffffff"
                style={switchFlipStyle}
              />
            </View>
          )}

          {/* Notification Settings (Supervisor only) */}
          {onOpenNotificationSettings && (
            <TouchableOpacity
              style={[localStyles.row, { borderBottomColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              onPress={onOpenNotificationSettings}
              activeOpacity={0.75}
            >
              <View style={[localStyles.rowMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[localStyles.iconBox, { backgroundColor: orangeTint }]}>
                  <Ionicons name="notifications-outline" size={18} color={iconInk} />
                </View>
                <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[localStyles.rowTitle, { color: colors.textPrimary }]}>إعدادات الإشعارات</Text>
                  <Text style={[localStyles.rowSub, { color: colors.textSecondary }]}>
                    منع إشعارات بدء أو إنهاء العمل
                  </Text>
                </View>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          )}

          {/* Change Password */}
          <TouchableOpacity
            style={[localStyles.row, { borderBottomColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}
            onPress={onOpenPasswordModal}
            activeOpacity={0.75}
          >
            <View style={[localStyles.rowMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[localStyles.iconBox, { backgroundColor: purpleTint }]}>
                <Ionicons name="key-outline" size={18} color={iconInk} />
              </View>
              <Text style={[localStyles.rowTitle, { color: colors.textPrimary }]}>{t.changePassword}</Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Privacy Policy */}
          <TouchableOpacity
            style={[localStyles.row, { borderBottomWidth: 0, flexDirection: isRTL ? 'row-reverse' : 'row' }]}
            onPress={() => {
              const url = 'https://ops.kerd2sy.com/privacy';
              WebBrowser.openBrowserAsync(url).catch(() => {
                Linking.openURL(url).catch(() => {});
              });
            }}
            activeOpacity={0.75}
          >
            <View style={[localStyles.rowMain, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[localStyles.iconBox, { backgroundColor: blueTint }]}>
                <Ionicons name="shield-checkmark-outline" size={18} color={iconInk} />
              </View>
              <Text style={[localStyles.rowTitle, { color: colors.textPrimary }]}>
                {lang === 'en' ? 'Privacy Policy' : lang === 'ur' ? 'رازداری کی پالیسی' : lang === 'bn' ? 'গোপনীয়তা নীতি' : 'سياسة الخصوصية'}
              </Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Standalone Logout Button */}
      <TouchableOpacity
        style={[
          styles.logoutBtnCard,
          { backgroundColor: redTint, borderColor: redBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
        onPress={onLogout}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={20} color={iconInk} />
        <Text style={[styles.logoutBtnText, { color: iconInk }]}>{t.logout}</Text>
      </TouchableOpacity>
    </ModuleErrorBoundary>
  );
});

const localStyles = StyleSheet.create({
  groupSurface: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 12 },
  row: { paddingVertical: 12, justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  rowMain: { alignItems: 'center', gap: 11, flex: 1 },
  rowEnd: { alignItems: 'center', gap: 6 },
  iconBox: { width: 34, height: 34, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  rowTitle: { fontSize: 13.5, fontWeight: '700' },
  rowSub: { fontSize: 11, marginTop: 1 },
  pill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  pillTxt: { fontSize: 11.5, fontWeight: '800' },
  rtlSwitch: { transform: [{ scaleX: -1 }] },
});
