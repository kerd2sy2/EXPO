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
import { AAMS_BUTTON_GRADIENT } from '../../constants/delegateTheme';
import { ReturningUserPreview } from '../../services/api/returningUserStorage';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { loginScreenStyles as styles } from './loginScreenStyles';
import { formatLockoutCountdown } from './loginLockout';
import { ReturningUserHeader } from './ReturningUserHeader';
import { SmartPasswordInput } from './SmartPasswordInput';

interface LoginFormCardProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  t: any;
  returningUser: ReturningUserPreview | null;
  isSwitchingAccount: boolean;
  usePasswordFallback: boolean;
  loginInput: string;
  passwordInput: string;
  showPassword: boolean;
  passwordErrorTrigger: number;
  passwordHasError: boolean;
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
  onSwitchAccount: () => void;
  onReturnToAccount: () => void;
  onUsePasswordFallback: () => void;
}

export const LoginFormCard: React.FC<LoginFormCardProps> = React.memo(({
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  t,
  returningUser,
  isSwitchingAccount,
  usePasswordFallback,
  loginInput,
  passwordInput,
  showPassword,
  passwordErrorTrigger,
  passwordHasError,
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
  onSwitchAccount,
  onReturnToAccount,
  onUsePasswordFallback,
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
  const usePasswordLabel =
    lang === 'en'
      ? 'Sign in with PIN / Password'
      : lang === 'ur'
        ? 'PIN / پاس ورڈ سے لاگ ان کریں'
        : lang === 'bn'
          ? 'PIN / পাসওয়ার্ড দিয়ে লগইন করুন'
          : 'الدخول برمز PIN / كلمة المرور';
  const returnToAccountLabel =
    lang === 'en'
      ? 'Back to Account'
      : lang === 'ur'
        ? 'اکاؤنٹ پر واپس جائیں'
        : lang === 'bn'
          ? 'অ্যাকাউন্টে ফিরে যান'
          : 'الرجوع إلى الحساب';
  const biometricBtnLabel =
    lang === 'en'
      ? 'Unlock with Biometrics'
      : lang === 'ur'
        ? 'بائیو میٹرک سے لاگ ان کریں'
        : lang === 'bn'
          ? 'বায়োমেট্রিক দিয়ে আনলক করুন'
          : 'تسجيل الدخول بالبصمة';

  const alignText: 'left' | 'right' = I18nManager.isRTL
    ? isRTL
      ? 'left'
      : 'right'
    : isRTL
      ? 'right'
      : 'left';
  const writeDir: 'rtl' | 'ltr' = isRTL ? 'rtl' : 'ltr';

  const activeReturningUser = !isSwitchingAccount ? returningUser : null;
  const showBiometricPrimary = Boolean(activeReturningUser && isBiometricSupported && !usePasswordFallback);

  return (
    <ModuleErrorBoundary moduleName="بطاقة تسجيل الدخول" colors={colors}>
      <View
        style={[
          styles.loginCard,
          { backgroundColor: colors.card, borderColor: colors.border, direction: 'ltr' },
        ]}
      >
        {activeReturningUser ? (
          <ReturningUserHeader
            user={activeReturningUser}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            onSwitchAccount={onSwitchAccount}
          />
        ) : (
          <>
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
          </>
        )}

        {showBiometricPrimary ? (
          <>
            <TouchableOpacity
              style={[
                styles.primaryButton,
                AAMS_BUTTON_GRADIENT,
                { opacity: biometricLoading || submitting ? 0.78 : 1 },
              ]}
              onPress={onBiometricAuth}
              disabled={biometricLoading || submitting}
              activeOpacity={0.85}
            >
              {biometricLoading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <View style={[styles.buttonContentRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Ionicons name="finger-print" size={22} color="#ffffff" />
                  <Text style={styles.primaryButtonText}>{biometricBtnLabel}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.biometricBtn,
                {
                  borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.14)' : '#e2e8f0',
                  backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
                },
              ]}
              onPress={onUsePasswordFallback}
              disabled={biometricLoading || submitting}
              activeOpacity={0.8}
            >
              <View style={[styles.buttonContentRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Ionicons name="keypad-outline" size={18} color={colors.textSecondary} />
                <Text style={[styles.biometricBtnText, { color: colors.textPrimary }]}>
                  {usePasswordLabel}
                </Text>
              </View>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {!activeReturningUser ? (
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir },
                  ]}
                >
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
                    style={[
                      styles.input,
                      { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir },
                    ]}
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
            ) : null}

            <SmartPasswordInput
              label={isRTL ? 'كلمة السر' : t.passwordLabel || 'Password'}
              placeholder={isRTL ? 'كلمة السر' : t.passwordPlaceholder || 'Password'}
              value={passwordInput}
              showPassword={showPassword}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              alignText={alignText}
              writeDir={writeDir}
              errorTrigger={passwordErrorTrigger}
              hasError={passwordHasError}
              autoFocus={Boolean(activeReturningUser && usePasswordFallback)}
              normalizeDigits={normalizeDigits}
              onChangePassword={onChangePassword}
              onToggleShowPassword={onToggleShowPassword}
              onSubmit={onLoginPress}
            />

            <TouchableOpacity
              style={[
                styles.primaryButton,
                isLocked
                  ? { backgroundColor: isDarkMode ? '#334155' : '#94a3b8', opacity: 0.85 }
                  : AAMS_BUTTON_GRADIENT,
                { marginTop: 6 },
              ]}
              onPress={onLoginPress}
              disabled={submitting || biometricLoading || isLocked}
              activeOpacity={0.85}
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

            {isSwitchingAccount && returningUser ? (
              <TouchableOpacity
                style={[
                  styles.biometricBtn,
                  {
                    borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.15)' : '#e2e8f0',
                    backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
                  },
                ]}
                onPress={onReturnToAccount}
                disabled={submitting}
                activeOpacity={0.8}
              >
                <View style={[styles.buttonContentRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Ionicons
                    name={isRTL ? 'arrow-forward-outline' : 'arrow-back-outline'}
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={[styles.biometricBtnText, { color: colors.textPrimary }]}>
                    {returnToAccountLabel}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : isBiometricSupported ? (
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
                      {biometricBtnLabel}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    </ModuleErrorBoundary>
  );
});
