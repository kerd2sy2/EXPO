import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  I18nManager,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { ThemeColors, Language } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { loginScreenStyles as styles } from './loginScreenStyles';
import { formatLockoutCountdown } from './loginLockout';

interface LoginFormCardProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  t: any;
  loginInput: string;
  passwordInput: string;
  showPassword: boolean;
  submitting: boolean;
  biometricLoading: boolean;
  isBiometricSupported: boolean;
  lockoutRemainingSec?: number;
  normalizeDigits: (str: string) => string;
  onChangeLogin: (val: string) => void;
  onChangePassword: (val: string) => void;
  onToggleShowPassword: () => void;
  onLoginPress: () => void;
  onBiometricAuth: () => void;
}

export const LoginFormCard: React.FC<LoginFormCardProps> = React.memo(({
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  t,
  loginInput,
  passwordInput,
  showPassword,
  submitting,
  biometricLoading,
  isBiometricSupported,
  lockoutRemainingSec = 0,
  normalizeDigits,
  onChangeLogin,
  onChangePassword,
  onToggleShowPassword,
  onLoginPress,
  onBiometricAuth,
}) => {
  const isLocked = lockoutRemainingSec > 0;
  const lockedBtnLabel =
    lang === 'en'
      ? `Locked (${formatLockoutCountdown(lockoutRemainingSec)})`
      : lang === 'ur'
        ? `مقفل (${formatLockoutCountdown(lockoutRemainingSec)})`
        : lang === 'bn'
          ? `লক (${formatLockoutCountdown(lockoutRemainingSec)})`
          : `مقفل مؤقتاً (${formatLockoutCountdown(lockoutRemainingSec)})`;
  const lockedHintText =
    lang === 'en'
      ? 'Too many failed attempts (3). Please wait 2 minutes before trying again.'
      : lang === 'ur'
        ? '3 غلط کوششوں کے بعد براہ کرم 2 منٹ انتظار کریں۔'
        : lang === 'bn'
          ? '৩টি ভুল চেষ্টার পর অনুগ্রহ করে ২ মিনিট অপেক্ষা করুন।'
          : 'تم تجاوز 3 محاولات خاطئة، يرجى الانتظار دقيقتين قبل المحاولة مجدداً.';
  const alignText: 'left' | 'right' = I18nManager.isRTL
    ? isRTL
      ? 'left'
      : 'right'
    : isRTL
    ? 'right'
    : 'left';
  const writeDir: 'rtl' | 'ltr' = isRTL ? 'rtl' : 'ltr';

  return (
  <ModuleErrorBoundary moduleName="بطاقة تسجيل الدخول" colors={colors}>
    <View style={[styles.loginCard, { backgroundColor: colors.card, borderColor: colors.border, direction: 'ltr' }]}>
      <Text
        style={[
          styles.loginCardTitle,
          { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir },
        ]}
      >
        {isRTL ? 'تسجيل الدخول' : t.loginTitle || 'Log In'}
      </Text>
      <Text
        style={[
          styles.loginCardSubtitle,
          { color: colors.textSecondary, textAlign: alignText, writingDirection: writeDir },
        ]}
      >
        {isRTL
          ? 'بوابة شفتات المناديب والمتابعة الميدانية والطلبات'
          : t.loginSubtitle || 'Delegate Shift Portal'}
      </Text>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir }]}>
          {isRTL ? 'رقم الهاتف' : t.phoneLabel || 'Phone Number'}
        </Text>
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.inputBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <View style={styles.inputIcon}>
            <Feather name="phone" size={18} color={colors.textSecondary} />
          </View>
          <TextInput
            style={[styles.input, { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir }]}
            placeholder={isRTL ? 'رقم الهاتف' : 'Phone Number'}
            placeholderTextColor="#94a3b8"
            value={loginInput}
            onChangeText={(val) => {
              const clean = normalizeDigits(val).replace(/[^0-9+]/g, '').slice(0, 14);
              onChangeLogin(clean);
            }}
            maxLength={14}
            keyboardType="phone-pad"
            autoCapitalize="none"
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir }]}>
          {isRTL ? 'كلمة السر' : t.passwordLabel}
        </Text>
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.inputBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <TouchableOpacity onPress={onToggleShowPassword} style={styles.inputIcon}>
            <Feather name={showPassword ? 'eye' : 'eye-off'} size={18} color={colors.textSecondary} />
          </TouchableOpacity>
          <TextInput
            style={[styles.input, { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir }]}
            placeholder={isRTL ? 'كلمة السر' : t.passwordPlaceholder || 'Password'}
            placeholderTextColor="#94a3b8"
            value={passwordInput}
            onChangeText={(val) => {
              const clean = normalizeDigits(val).replace(/[^0-9]/g, '');
              onChangePassword(clean);
            }}
            keyboardType="number-pad"
            autoCapitalize="none"
            secureTextEntry={!showPassword}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.primaryButton,
          {
            backgroundColor: isLocked ? (isDarkMode ? '#334155' : '#94a3b8') : colors.primary,
            marginTop: 12,
            opacity: isLocked ? 0.85 : 1,
          },
        ]}
        onPress={onLoginPress}
        disabled={submitting || biometricLoading || isLocked}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" size="small" />
        ) : (
          <View style={[styles.buttonContentRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Ionicons name={isLocked ? 'lock-closed' : 'log-in-outline'} size={20} color="#ffffff" />
            <Text style={styles.primaryButtonText}>
              {isLocked ? lockedBtnLabel : isRTL ? 'سجل الدخول' : t.loginBtn}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {isLocked ? (
        <Text
          style={{
            marginTop: 8,
            fontSize: 12,
            fontWeight: '600',
            color: '#ef4444',
            textAlign: 'center',
          }}
        >
          {lockedHintText}
        </Text>
      ) : null}

      {isBiometricSupported ? (
        <TouchableOpacity
          style={[
            styles.biometricBtn,
            {
              borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.15)' : '#e2e8f0',
              backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
            },
          ]}
          onPress={onBiometricAuth}
          disabled={biometricLoading || submitting}
          activeOpacity={0.8}
        >
          {biometricLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <View style={[styles.buttonContentRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="finger-print" size={22} color={colors.primary} />
              <Text style={[styles.biometricBtnText, { color: colors.textPrimary }]}>
                {isRTL ? 'تسجيل الدخول بالبصمة' : 'Login with Biometrics'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  </ModuleErrorBoundary>
  );
});
