import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { Language, ThemeColors } from '../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../constants/delegateTheme';

export type UpdateModalState = 'CHECKING' | 'DOWNLOADING' | 'READY' | 'UP_TO_DATE' | 'ERROR' | 'STORE_REQUIRED';

const STORE_FALLBACK_TEXT: Record<Language, { title: string; message: string; button: string }> = {
  ar: {
    title: 'تحديث جديد متوفر',
    message: 'يتوفر إصدار جديد ومهم للتطبيق. انقر للتحديث الآن للاستمرار في العمل.',
    button: 'انقر للتحديث',
  },
  en: {
    title: 'New Update Available',
    message: 'An important new version is available. Tap to update now to continue.',
    button: 'Tap to Update',
  },
  ur: {
    title: 'نیا اپ ڈیٹ دستیاب ہے',
    message: 'ایپ کا نیا اور اہم ورژن دستیاب ہے۔ جاری رکھنے کے لیے ابھی اپ ڈیٹ کرنے پر ٹیپ کریں۔',
    button: 'اپ ڈیٹ کرنے کے لیے ٹیپ کریں',
  },
  bn: {
    title: 'নতুন আপডেট উপলব্ধ',
    message: 'অ্যাপের একটি গুরুত্বপূর্ণ নতুন সংস্করণ উপলব্ধ। চালিয়ে যেতে এখনই আপডেট করতে ট্যাপ করুন।',
    button: 'আপডেট করতে ট্যাপ করুন',
  },
};

interface AppUpdateBottomSheetProps {
  visible: boolean;
  state: UpdateModalState;
  errorMessage?: string;
  storeTitle?: string;
  storeButtonText?: string;
  lang?: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onApplyUpdate: () => void;
  onCheckAgain: () => void;
  onClose: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const AppUpdateBottomSheet: React.FC<AppUpdateBottomSheetProps> = ({
  visible,
  state,
  errorMessage,
  storeTitle,
  storeButtonText,
  lang,
  colors,
  isDarkMode,
  isRTL,
  onApplyUpdate,
  onCheckAgain,
  onClose,
}) => {
  const effectiveLang: Language = lang || (isRTL ? 'ar' : 'en');
  const storeFallback = STORE_FALLBACK_TEXT[effectiveLang] || STORE_FALLBACK_TEXT.ar;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(sheetTranslateY, {
          toValue: 0,
          bounciness: 4,
          speed: 13,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: SCREEN_HEIGHT,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  // Pulse animation when update is ready
  useEffect(() => {
    if (state === 'READY') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, [state]);

  // Auto-close when UP_TO_DATE animation completes (+ 1s buffer)
  useEffect(() => {
    let timer: any;
    if (visible && state === 'UP_TO_DATE') {
      timer = setTimeout(() => {
        onClose();
      }, 3500);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [visible, state, onClose]);

  // Block hardware back when mandatory store update is required
  useEffect(() => {
    if (!visible || state !== 'STORE_REQUIRED') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [visible, state]);

  if (!visible) return null;
  const isMandatory = state === 'STORE_REQUIRED';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Backdrop */}
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: backdropAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.6],
            }),
          },
        ]}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={isMandatory ? undefined : onClose} />
      </Animated.View>

      {/* Bottom Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            transform: [{ translateY: sheetTranslateY }],
          },
        ]}
      >
        {/* Drag Handle Indicator */}
        <View style={styles.handleContainer}>
          <View style={[styles.handle, { backgroundColor: isDarkMode ? '#475569' : '#cbd5e1' }]} />
        </View>

        {/* Dynamic Icon / Lottie Box */}
        <View style={styles.iconCenterWrap}>
          {(state === 'READY' || state === 'DOWNLOADING' || state === 'STORE_REQUIRED') && (
            <View style={{ width: 140, height: 140, alignItems: 'center', justifyContent: 'center' }}>
              <LottieView
                source={require('../../../../assets/animations/lottie/app_update_available.lottie')}
                autoPlay={true}
                loop={true}
                style={{ width: 140, height: 140 }}
              />
            </View>
          )}

          {state === 'CHECKING' && (
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: colors.primaryLight,
                  borderColor: colors.primary,
                },
              ]}
            >
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          )}

          {state === 'UP_TO_DATE' && (
            <View style={{ width: 140, height: 140, alignItems: 'center', justifyContent: 'center' }}>
              <LottieView
                source={require('../../../../assets/animations/lottie/app_up_to_date.lottie')}
                autoPlay={true}
                loop={false}
                style={{ width: 130, height: 130 }}
                onAnimationFinish={() => {
                  setTimeout(() => {
                    onClose();
                  }, 1000);
                }}
              />
            </View>
          )}

          {state === 'ERROR' && (
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  borderColor: '#ef4444',
                },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={38} color="#dc2626" />
            </View>
          )}
        </View>

        {/* Texts */}
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {state === 'READY' && (isRTL ? 'يوجد تحديث سحابي جديد متوفر' : 'New Cloud Update Available')}
            {state === 'DOWNLOADING' && (isRTL ? 'جارِ تنزيل وتطبيق التحديث...' : 'Downloading and applying update...')}
            {state === 'CHECKING' && (isRTL ? 'جارِ التحقق من التحديثات...' : 'Checking for Updates...')}
            {state === 'UP_TO_DATE' && (isRTL ? 'أنت على آخر إصدار' : 'Your App is Up-to-Date')}
            {state === 'ERROR' && (isRTL ? 'تعذر جلب التحديث' : 'Update Check Failed')}
            {state === 'STORE_REQUIRED' && (storeTitle || storeFallback.title)}
          </Text>

          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {state === 'STORE_REQUIRED' && (errorMessage || storeFallback.message)}
            {state === 'READY' &&
              (isRTL
                ? 'يتوفر إصدار جديد يتضمن ترقيات وتحسينات للنظام. هل تريد تطبيقه الآن؟'
                : 'A new update is available with system improvements. Apply now?')}
            {state === 'DOWNLOADING' &&
              (isRTL
                ? 'يرجى الانتظار ثوانٍ معدودة، سيتم إعادة تشغيل التطبيق تلقائياً بالنسخة المحدثة...'
                : 'Please wait a few seconds, the app will reload with the latest version...')}
            {state === 'CHECKING' &&
              (isRTL
                ? 'يتم فحص خادم التحديثات السحابية لتوفير أحدث نسخة معتمدة...'
                : 'Checking the cloud server for the latest approved release...')}
            {state === 'UP_TO_DATE' &&
              (isRTL
                ? 'تطبيقك محدث بالكامل ومزود بأحدث التحسينات والميزات المعتمدة.'
                : 'Your app is fully up to date with the latest approved features.')}
            {state === 'ERROR' &&
              (errorMessage ||
                (isRTL
                  ? 'تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.'
                  : 'Please check your internet connection and try again.'))}
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          {state === 'STORE_REQUIRED' && (
            <TouchableOpacity
              style={[styles.primaryBtn, AAMS_BUTTON_GRADIENT]}
              onPress={onApplyUpdate}
              activeOpacity={0.85}
            >
              <Ionicons name="cloud-download-outline" size={20} color="#ffffff" />
              <Text style={styles.primaryBtnText}>
                {storeButtonText || storeFallback.button}
              </Text>
            </TouchableOpacity>
          )}

          {state === 'READY' && (
            <>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: '#16a34a' }]}
                onPress={onApplyUpdate}
                activeOpacity={0.85}
              >
                <Ionicons name="refresh-circle-outline" size={22} color="#ffffff" />
                <Text style={styles.primaryBtnText}>
                  {isRTL ? 'إعادة تشغيل وتطبيق التحديث الآن' : 'Restart & Apply Update Now'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
                  {isRTL ? 'تطبيق التحديث لاحقاً' : 'Apply Later'}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {state === 'ERROR' && (
            <>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={onCheckAgain}
                activeOpacity={0.85}
              >
                <Ionicons name="refresh" size={18} color="#ffffff" />
                <Text style={styles.primaryBtnText}>{isRTL ? 'إعادة المحاولة' : 'Retry'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
                  {isRTL ? 'إغلاق' : 'Close'}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {(state === 'CHECKING' || state === 'DOWNLOADING') && (
            <TouchableOpacity
              style={[styles.secondaryBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
                {isRTL ? 'إخفاء ومتابعة في الخلفية' : 'Hide in Background'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 32,
    elevation: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  iconCenterWrap: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 14,
  },
  iconBox: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  actionsContainer: {
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
