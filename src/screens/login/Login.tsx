import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StatusBar,
  Keyboard,
  KeyboardEvent,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { ThemeColors, Language } from '../../types/delegate';
import { LanguageModal } from '../../components/modals/common/language/Language';
import { ActionAlertBottomSheet, AlertModalConfig } from '../../components/modals/common/ActionAlert';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { HumanVerificationScreen } from '../human-verification/HumanVerification';
import {
  isBiometricEnabled,
  getSavedCredentialsForBiometrics,
  setAuthToken,
  refreshAuthToken,
  saveCachedUser,
} from '../../services/api';
import { loginScreenStyles as styles } from './loginScreenStyles';
import { LoginFormCard } from './LoginFormCard';
import { useBrandLogo } from '../../hooks/app/useBrandLogo';
import {
  clearLoginLockout,
  getLoginLockoutRemaining,
  recordFailedLoginAttempt,
} from './loginLockout';

interface LoginScreenProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang: Language;
  onSetLang: (lang: Language) => void;
  onLogin: (phone?: string, pass?: string) => Promise<void>;
  onOtpSuccess: (loginResp: any) => Promise<void>;
  loginError: string;
  submitting: boolean;
}

const normalizeDigits = (str: string) =>
  str
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString())
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());

export const LoginScreen: React.FC<LoginScreenProps> = React.memo(({
  colors,
  isDarkMode,
  isRTL,
  t,
  lang,
  onSetLang,
  onLogin,
  onOtpSuccess,
  loginError,
  submitting,
}) => {
  const insets = useSafeAreaInsets();
  const { logoSource } = useBrandLogo();
  const scrollRef = useRef<any>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [alertConfig, setAlertConfig] = useState<AlertModalConfig | null>(null);
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [screenStep, setScreenStep] = useState<'form' | 'verify'>('form');
  const [pendingCredentials, setPendingCredentials] = useState<{ phone: string; pass: string } | null>(null);
  const [lockoutRemainingSec, setLockoutRemainingSec] = useState(0);

  useEffect(() => {
    let active = true;
    const rawNormalizedPhone = normalizeDigits(loginInput.trim());
    const cleanPhone = rawNormalizedPhone.replace(/[^0-9+]/g, '') || rawNormalizedPhone;
    if (!cleanPhone) {
      setLockoutRemainingSec(0);
      return;
    }
    getLoginLockoutRemaining(cleanPhone).then((sec) => {
      if (active) setLockoutRemainingSec(sec);
    });
    return () => {
      active = false;
    };
  }, [loginInput, screenStep]);

  useEffect(() => {
    if (lockoutRemainingSec <= 0) return;
    const timer = setInterval(() => {
      setLockoutRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutRemainingSec > 0]);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      const kh = e?.endCoordinates?.height || 0;
      setKeyboardHeight(kh);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    });
    const subHide = Keyboard.addListener(hideEv, () => {
      setKeyboardHeight(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  useEffect(() => {
    const checkBiometrics = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const enabled = await isBiometricEnabled();
        const saved = await getSavedCredentialsForBiometrics();
        setIsBiometricSupported(Boolean(hasHardware && isEnrolled && enabled && saved && saved.user));
      } catch (e) {
        console.log('Biometric support check notice:', e);
        setIsBiometricSupported(false);
      }
    };
    checkBiometrics();
  }, []);

  // Login errors are presented cleanly inside HumanVerificationScreen's error sheet;
  // avoid re-opening stale error alerts on the form screen after navigating back.
  void loginError;

  const handleBiometricAuth = useCallback(async () => {
    try {
      setBiometricLoading(true);
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: isRTL ? 'تسجيل الدخول باستخدام البصمة' : 'Login with Biometrics',
        cancelLabel: isRTL ? 'إلغاء' : 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        const saved = await getSavedCredentialsForBiometrics();

        if (saved && saved.user && saved.token) {
          await setAuthToken(saved.token, saved.refreshToken || saved.token);

          let refreshed: string | null = null;
          try {
            refreshed = await refreshAuthToken();
          } catch {
            refreshed = null;
          }

          if (!refreshed) {
            await setAuthToken(null);
            setAlertConfig({
              type: 'warning',
              title: isRTL ? 'انتهت الجلسة' : 'Session Expired',
              message: isRTL
                ? 'انتهت صلاحية الجلسة المحفوظة. يرجى تسجيل الدخول بكلمة المرور للمتابعة.'
                : 'Your saved session has expired. Please log in with your password to continue.',
              primaryButtonText: isRTL ? 'حسناً' : 'OK',
            });
            return;
          }

          await saveCachedUser(saved.user);
          await onOtpSuccess({
            access_token: refreshed,
            refresh_token: refreshed,
            ...(saved.user?.is_admin ? { admin: saved.user } : { employee: saved.user }),
          });
        } else {
          setAlertConfig({
            type: 'info',
            title: isRTL ? 'تفعيل البصمة' : 'Biometrics Setup',
            message: isRTL
              ? 'يرجى تسجيل الدخول لمرة واحدة وتفعيل البصمة من الملف الشخصي لربط بصمتك بالحساب.'
              : 'Please log in once and enable biometrics from your profile to link your account.',
            primaryButtonText: isRTL ? 'حسناً' : 'OK',
          });
        }
      }
    } catch (err) {
      console.log('Biometric auth error:', err);
    } finally {
      setBiometricLoading(false);
    }
  }, [isRTL, onOtpSuccess]);

  const handleLoginPress = useCallback(async () => {
    if (submitting || biometricLoading) return;

    const rawNormalizedPhone = normalizeDigits(loginInput.trim());
    const rawNormalizedPass = normalizeDigits(passwordInput.trim());

    if (!rawNormalizedPhone) {
      setAlertConfig({
        type: 'error',
        title: isRTL ? 'تنبيه تسجيل الدخول' : t.loginAlertTitle || 'Login Notice',
        message: isRTL ? 'يرجى إدخال رقم الهاتف' : t.phoneRequired || 'Phone number is required',
        primaryButtonText: isRTL ? 'حسناً' : 'OK',
      });
      return;
    }
    if (!rawNormalizedPass) {
      setAlertConfig({
        type: 'error',
        title: isRTL ? 'تنبيه تسجيل الدخول' : t.loginAlertTitle || 'Login Notice',
        message: isRTL ? 'يرجى إدخال كلمة المرور' : t.passwordRequired || 'Password is required',
        primaryButtonText: isRTL ? 'حسناً' : 'OK',
      });
      return;
    }

    const cleanPhone = rawNormalizedPhone.replace(/[^0-9+]/g, '') || rawNormalizedPhone;
    const remaining = await getLoginLockoutRemaining(cleanPhone);
    if (remaining > 0) {
      setLockoutRemainingSec(remaining);
      return;
    }

    setPendingCredentials({ phone: cleanPhone, pass: rawNormalizedPass });
    setScreenStep('verify');
  }, [submitting, biometricLoading, loginInput, passwordInput, isRTL, t.loginAlertTitle, t.phoneRequired, t.passwordRequired]);

  if (screenStep === 'verify' && pendingCredentials) {
    return (
      <View style={{ flex: 1 }}>
        <ModuleErrorBoundary moduleName="التحقق البشري" colors={colors} onReset={() => setScreenStep('form')}>
          <HumanVerificationScreen
            colors={colors}
            isDarkMode={isDarkMode}
            appName="AAMS"
            isRTL={isRTL}
            lang={lang}
            onSetLang={onSetLang}
            onVerify={async () => {
              try {
                await onLogin(pendingCredentials.phone, pendingCredentials.pass);
                await clearLoginLockout(pendingCredentials.phone);
              } catch (err: any) {
                const res = await recordFailedLoginAttempt(pendingCredentials.phone);
                if (res.locked) {
                  setLockoutRemainingSec(res.remainingSeconds);
                  const lockMsg =
                    lang === 'en'
                      ? 'Too many wrong attempts (3). Sign in is locked for 2 minutes.'
                      : lang === 'ur'
                        ? '3 غلط کوششوں کے بعد لاگ ان 2 منٹ کے لیے مقفل کر دیا گیا ہے۔'
                        : lang === 'bn'
                          ? '৩টি ভুল চেষ্টার পর ২ মিনিটের জন্য লগইন লক করা হয়েছে।'
                          : 'تم تجاوز 3 محاولات خاطئة، تم قفل تسجيل الدخول لمدة دقيقتين.';
                  throw new Error(lockMsg);
                }
                throw err;
              }
            }}
            onBack={() => {
              setAlertConfig(null);
              setScreenStep('form');
            }}
          />
        </ModuleErrorBoundary>
      </View>
    );
  }

  const isKeyboardOpen = keyboardHeight > 0;
  // On Android, adjustResize already shrinks the window when the keyboard opens;
  // adding keyboardHeight as paddingBottom causes a 2x offset that pushes inputs off the top of the screen.
  const scrollBottomPadding =
    Platform.OS === 'ios'
      ? isKeyboardOpen
        ? keyboardHeight + 16
        : 54
      : isKeyboardOpen
        ? 24
        : 54;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.loginScrollContent,
          {
            justifyContent: Platform.OS === 'ios' && isKeyboardOpen ? 'flex-end' : 'center',
            paddingBottom: scrollBottomPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.loginWrapper}>
          <TouchableOpacity
            style={[
              styles.brandHorizontalLockup,
              { flexDirection: 'row', direction: 'ltr', marginBottom: isKeyboardOpen ? 14 : 26 },
            ]}
            onPress={() => setShowLangModal(true)}
            activeOpacity={0.75}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Image
              source={logoSource}
              style={isKeyboardOpen ? styles.brandLogoMarkCompact : styles.brandLogoMark}
              resizeMode="contain"
            />
            <View style={[styles.brandTextCol, { alignItems: 'flex-start' }]}>
              <Text style={[styles.brandMainTitle, { color: isDarkMode ? '#ffffff' : '#090a0f' }]}>
                AAMS
              </Text>
              <Text style={[styles.brandSubTitle, { color: isDarkMode ? '#fb923c' : '#ea580c' }]}>
                LOGISTICS
              </Text>
            </View>
          </TouchableOpacity>

          <LoginFormCard
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            t={t}
            loginInput={loginInput}
            passwordInput={passwordInput}
            showPassword={showPassword}
            submitting={submitting}
            biometricLoading={biometricLoading}
            isBiometricSupported={isBiometricSupported}
            lockoutRemainingSec={lockoutRemainingSec}
            normalizeDigits={normalizeDigits}
            onChangeLogin={setLoginInput}
            onChangePassword={setPasswordInput}
            onToggleShowPassword={() => setShowPassword((prev) => !prev)}
            onLoginPress={handleLoginPress}
            onBiometricAuth={handleBiometricAuth}
          />
        </View>
      </ScrollView>

      {!isKeyboardOpen ? (
        <View
          style={[styles.versionFooter, { bottom: Math.max(insets.bottom, 12) }]}
          pointerEvents="none"
        >
          <Text style={[styles.versionFooterText, { color: colors.textSecondary }]}>
            {lang === 'ar' ? 'الإصدار 3.0.0' : 'v3.0.0'}
          </Text>
        </View>
      ) : null}

      {showLangModal && (
        <ModuleErrorBoundary moduleName="اختيار اللغة" colors={colors} fallback={null}>
          <LanguageModal
            visible={showLangModal}
            currentLang={lang}
            colors={colors}
            t={t}
            onSelectLang={(newLang) => {
              onSetLang(newLang);
              setShowLangModal(false);
            }}
            onClose={() => setShowLangModal(false)}
          />
        </ModuleErrorBoundary>
      )}

      {Boolean(alertConfig) && (
        <ModuleErrorBoundary moduleName="تنبيه تسجيل الدخول" colors={colors} fallback={null}>
          <ActionAlertBottomSheet
            config={alertConfig}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onClose={() => setAlertConfig(null)}
          />
        </ModuleErrorBoundary>
      )}
    </SafeAreaView>
  );
});
