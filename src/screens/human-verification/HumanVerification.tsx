import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Animated,
  PanResponder,
  ActivityIndicator,
  StatusBar,
  TouchableOpacity,
  BackHandler,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeColors, Language } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import {
  VerificationLanguage,
  verificationTranslations,
  getLocalizedAppName,
} from './humanVerificationI18n';
import {
  HV_TRACK_WIDTH,
  HV_KNOB_SIZE,
  HV_MAX_SLIDE,
  humanVerificationStyles as styles,
} from './humanVerificationStyles';

export type { VerificationLanguage };
export { verificationTranslations, getLocalizedAppName };

export interface HumanVerificationScreenProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  appName: string;
  isRTL?: boolean;
  lang?: Language | VerificationLanguage | string;
  onSetLang?: (lang: any) => void;
  onVerify: () => Promise<void>;
  onBack?: () => void;
  externalError?: string;
}

const ERROR_SHEET_TITLE: Record<VerificationLanguage, { title: string; retry: string }> = {
  ar: { title: 'تعذر تسجيل الدخول', retry: 'المحاولة مرة أخرى' },
  en: { title: 'Sign In Failed', retry: 'Try Again' },
  ur: { title: 'لاگ ان ناکام رہا', retry: 'دوبارہ کوشش کریں' },
  bn: { title: 'সাইন ইন ব্যর্থ হয়েছে', retry: 'আবার চেষ্টা করুন' },
};

export const HumanVerificationScreen: React.FC<HumanVerificationScreenProps> = ({
  colors,
  isDarkMode,
  appName,
  lang: propLang,
  onVerify,
  onBack,
  externalError,
}) => {
  const [currentLang, setCurrentLang] = useState<VerificationLanguage>(
    (propLang as VerificationLanguage) || 'ar'
  );
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (propLang && ['ar', 'en', 'ur', 'bn'].includes(propLang as string)) {
      setCurrentLang(propLang as VerificationLanguage);
    }
  }, [propLang]);

  useEffect(() => {
    if (!propLang) {
      (async () => {
        try {
          const stored =
            (await AsyncStorage.getItem('@aams_app_language')) ||
            (await AsyncStorage.getItem('aams_app_language'));
          if (stored && ['ar', 'en', 'ur', 'bn'].includes(stored)) {
            setCurrentLang(stored as VerificationLanguage);
          }
        } catch {}
      })();
    }
  }, [propLang]);

  useEffect(() => {
    if (externalError && externalError.trim()) {
      setErrorMessage(externalError.trim());
    }
  }, [externalError]);

  const isRTL = currentLang === 'ar' || currentLang === 'ur';
  const t = verificationTranslations[currentLang] || verificationTranslations.ar;
  const errCopy = ERROR_SHEET_TITLE[currentLang] || ERROR_SHEET_TITLE.ar;
  const localizedAppName = getLocalizedAppName(appName, currentLang);

  const isProcessingRef = useRef(false);
  const isVerifiedRef = useRef(false);
  const isMountedRef = useRef(true);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const lottieRef = useRef<any>(null);

  useEffect(() => {
    if (!onBack) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (errorMessage) {
        setErrorMessage(null);
        return true;
      }
      if (!isProcessingRef.current) {
        onBack();
      }
      return true;
    });
    return () => sub.remove();
  }, [onBack, errorMessage]);

  useEffect(() => {
    isMountedRef.current = true;
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    }).start();

    lottieRef.current?.play?.();

    return () => {
      isMountedRef.current = false;
      slideAnim.stopAnimation();
    };
  }, [fadeAnim, slideAnim]);

  const resetSliderAnimated = () => {
    slideAnim.stopAnimation();
    Animated.spring(slideAnim, {
      toValue: 0,
      friction: 7,
      tension: 40,
      useNativeDriver: false,
    }).start();
  };

  const handleSlideComplete = async () => {
    if (isProcessingRef.current || isVerifiedRef.current) return;
    isProcessingRef.current = true;
    isVerifiedRef.current = true;

    setVerified(true);
    setVerifying(true);
    setErrorMessage(null);

    slideAnim.stopAnimation();
    Animated.timing(slideAnim, {
      toValue: HV_MAX_SLIDE,
      duration: 120,
      useNativeDriver: false,
    }).start();

    try {
      await Promise.race([
        onVerify(),
        new Promise((_, reject) => setTimeout(() => reject(new Error(t.timeoutError)), 20000)),
      ]);

      setTimeout(() => {
        if (isMountedRef.current && isProcessingRef.current) {
          isProcessingRef.current = false;
          isVerifiedRef.current = false;
          setVerified(false);
          setVerifying(false);
          resetSliderAnimated();
        }
      }, 1500);
    } catch (err: any) {
      const rawMsg = String(err?.message || '');
      let msg = t.genericError;
      if (rawMsg.includes(t.timeoutError) || rawMsg.toLowerCase().includes('timeout')) {
        msg = t.timeoutError;
      } else if (
        rawMsg.includes('صلاحية') ||
        rawMsg.includes('مخصص') ||
        rawMsg.toLowerCase().includes('permission') ||
        rawMsg.toLowerCase().includes('access')
      ) {
        msg = t.permissionError;
      } else if (rawMsg) {
        msg = rawMsg;
      }
      if (isMountedRef.current) {
        setErrorMessage(msg);
      }

      slideAnim.stopAnimation();
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 7,
        tension: 40,
        useNativeDriver: false,
      }).start(() => {
        isProcessingRef.current = false;
        isVerifiedRef.current = false;
        if (isMountedRef.current) {
          setVerified(false);
          setVerifying(false);
        }
      });
    }
  };

  const handleSlideCompleteRef = useRef(handleSlideComplete);
  handleSlideCompleteRef.current = handleSlideComplete;

  // Strictly Left-to-Right slide across all languages
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isProcessingRef.current && !isVerifiedRef.current,
      onStartShouldSetPanResponderCapture: () => !isProcessingRef.current && !isVerifiedRef.current,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !isProcessingRef.current && !isVerifiedRef.current && Math.abs(gesture.dx) > 2,
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        !isProcessingRef.current && !isVerifiedRef.current && Math.abs(gesture.dx) > 2,
      onPanResponderGrant: () => {
        slideAnim.stopAnimation();
      },
      onPanResponderMove: (_, gesture) => {
        if (isProcessingRef.current || isVerifiedRef.current) return;
        const progress = Math.max(0, Math.min(gesture.dx, HV_MAX_SLIDE));
        slideAnim.setValue(progress);
      },
      onPanResponderRelease: (_, gesture) => {
        if (isProcessingRef.current || isVerifiedRef.current) return;
        const progress = Math.max(0, Math.min(gesture.dx, HV_MAX_SLIDE));
        if (progress >= HV_MAX_SLIDE * 0.72) {
          handleSlideCompleteRef.current();
        } else {
          resetSliderAnimated();
        }
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: () => {
        if (isProcessingRef.current || isVerifiedRef.current) return;
        resetSliderAnimated();
      },
    })
  ).current;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        {/* Large Open Hero Animation */}
        <ModuleErrorBoundary moduleName="شعار التحقق" colors={colors}>
          <View style={styles.animationSection}>
            <LottieView
              ref={lottieRef}
              source={require('../../../assets/animations/lottie/security_verify.lottie')}
              autoPlay
              loop
              style={styles.fullLottie}
              resizeMode="contain"
            />
          </View>
        </ModuleErrorBoundary>

        {/* Open Title, Subtitle & Left-to-Right Slider */}
        <ModuleErrorBoundary moduleName="مؤشر التحقق البشري" colors={colors}>
          <View style={styles.actionSection}>
            <Text
              style={[styles.mainTitle, { color: colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t.title}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t.subtitle(localizedAppName)}
            </Text>

            <View style={styles.sliderSection}>
              <View
                pointerEvents={verifying || verified ? 'none' : 'auto'}
                style={[
                  styles.track,
                  {
                    width: HV_TRACK_WIDTH,
                    backgroundColor: verified
                      ? '#10b98120'
                      : isDarkMode
                      ? '#0f172a'
                      : '#f1f5f9',
                    borderColor: verified ? '#10b981' : colors.border,
                  },
                ]}
              >
                <View pointerEvents="none" style={styles.trackFillWrap}>
                  <Animated.View
                    style={[
                      styles.trackFill,
                      {
                        width: slideAnim.interpolate({
                          inputRange: [0, HV_MAX_SLIDE],
                          outputRange: [HV_KNOB_SIZE + 8, HV_TRACK_WIDTH],
                          extrapolate: 'clamp',
                        }),
                        backgroundColor: verified ? '#10b98125' : `${colors.primary}22`,
                      },
                    ]}
                  />
                </View>

                <View pointerEvents="none" style={styles.trackLabelWrap}>
                  <Text
                    style={[
                      styles.trackLabel,
                      { color: verified ? '#059669' : isDarkMode ? '#94a3b8' : '#64748b' },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {verifying ? t.verifying : verified ? t.verified : t.slideAction}
                  </Text>
                </View>

                <Animated.View
                  {...(verifying || verified ? {} : panResponder.panHandlers)}
                  pointerEvents={verifying || verified ? 'none' : 'auto'}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={[
                    styles.knob,
                    {
                      transform: [
                        {
                          translateX: slideAnim.interpolate({
                            inputRange: [0, HV_MAX_SLIDE],
                            outputRange: [0, HV_MAX_SLIDE],
                            extrapolate: 'clamp',
                          }),
                        },
                      ],
                      backgroundColor: verified ? '#10b981' : colors.primary,
                      shadowColor: verified ? '#10b981' : colors.primary,
                    },
                  ]}
                >
                  {verifying ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Ionicons
                      name={verified ? 'checkmark' : 'arrow-forward'}
                      size={24}
                      color="#ffffff"
                    />
                  )}
                </Animated.View>
              </View>
            </View>

            <View style={[styles.trustFooter, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="lock-closed-outline" size={13} color={colors.textSecondary} />
              <Text style={[styles.trustText, { color: colors.textSecondary }]}>
                {t.trustFooter}
              </Text>
            </View>
          </View>
        </ModuleErrorBoundary>
      </Animated.View>

      {/* Bottom Sheet Modal for Any Login / Verification Error */}
      <Modal
        visible={Boolean(errorMessage)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setErrorMessage(null)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setErrorMessage(null)}>
          <Pressable
            style={[
              styles.sheetContainer,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <View
              style={[
                styles.sheetIconBadge,
                { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2' },
              ]}
            >
              <Ionicons name="alert-circle" size={30} color="#ef4444" />
            </View>

            <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
              {errCopy.title}
            </Text>
            <Text style={[styles.sheetMessage, { color: colors.textSecondary }]}>
              {errorMessage}
            </Text>

            {onBack ? (
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  setErrorMessage(null);
                  onBack();
                }}
                style={[
                  styles.sheetPrimaryBtn,
                  {
                    backgroundColor: colors.primary,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Ionicons
                  name={isRTL ? 'arrow-forward' : 'arrow-back'}
                  size={18}
                  color="#ffffff"
                />
                <Text style={styles.sheetPrimaryBtnText}>{t.backToLogin}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setErrorMessage(null)}
              style={[
                styles.sheetSecondaryBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                },
              ]}
            >
              <Text style={[styles.sheetSecondaryBtnText, { color: colors.textPrimary }]}>
                {errCopy.retry}
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};
