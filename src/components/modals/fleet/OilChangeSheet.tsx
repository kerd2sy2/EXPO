import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../types/delegate';

export interface OilChangeBottomSheetProps {
  visible: boolean;
  motorcycleNumber?: string;
  colors?: ThemeColors;
  isDarkMode?: boolean;
  isRTL?: boolean;
  lang?: Language;
  onClose: () => void;
  title?: string;
  message?: string;
  buttonText?: string;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const OIL_SHEET_COPY: Record<
  Language,
  { title: string; subtitle: string; bikePrefix: string; btn: string }
> = {
  ar: {
    title: 'حان موعد غيار الزيت',
    subtitle: 'توجه للمشرف لصرف زيت للدباب',
    bikePrefix: 'دباب',
    btn: 'فهمت',
  },
  en: {
    title: 'Oil Change Due Now',
    subtitle: 'Please visit your supervisor for an oil change',
    bikePrefix: 'Bike',
    btn: 'Got it',
  },
  ur: {
    title: 'آئل تبدیل کرنے کا وقت',
    subtitle: 'آئل کے لیے سپروائزر کے پاس جائیں',
    bikePrefix: 'بائیک',
    btn: 'سمجھ گیا',
  },
  bn: {
    title: 'তেল পরিবর্তনের সময় হয়েছে',
    subtitle: 'তেল নেওয়ার জন্য সুপারভাইজারের কাছে যান',
    bikePrefix: 'বাইক',
    btn: 'বুঝেছি',
  },
};

export const OilChangeBottomSheet: React.FC<OilChangeBottomSheetProps> = ({
  visible,
  motorcycleNumber,
  isDarkMode = false,
  isRTL = true,
  lang = 'ar',
  onClose,
  title,
  message,
  buttonText,
}) => {
  const insets = useSafeAreaInsets();
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const lottieRef = useRef<LottieView>(null);

  useEffect(() => {
    if (visible) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(sheetTranslateY, {
          toValue: 0,
          damping: 18,
          stiffness: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        lottieRef.current?.play();
      });
    } else {
      backdropAnim.setValue(0);
      sheetTranslateY.setValue(SCREEN_HEIGHT);
    }
  }, [visible, backdropAnim, sheetTranslateY]);

  if (!visible) return null;

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: SCREEN_HEIGHT,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const copy = OIL_SHEET_COPY[lang] || OIL_SHEET_COPY.ar;
  const displayTitle = title || copy.title;
  const displaySubtitle = message || copy.subtitle;
  const displayBtnText = buttonText || copy.btn;

  return (
    <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={handleDismiss}
      />
      <Animated.View
        style={[
          styles.sheetCard,
          {
            backgroundColor: isDarkMode ? '#141923' : '#ffffff',
            borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.28)' : 'rgba(239, 68, 68, 0.16)',
            paddingBottom: Math.max(insets.bottom, 20) + 8,
            transform: [{ translateY: sheetTranslateY }],
          },
        ]}
      >
        <View style={[styles.handleBar, { backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />

        {/* Large Prominent Lottie Animation */}
        <View style={styles.lottieWrap}>
          <LottieView
            ref={lottieRef}
            source={require('../../../../assets/animations/lottie/oil_maintenance.lottie')}
            autoPlay
            loop
            style={styles.lottieAnim}
            resizeMode="contain"
          />
        </View>

        {/* Compact Bike Pill */}
        {motorcycleNumber ? (
          <View
            style={[
              styles.bikePill,
              {
                flexDirection: isRTL ? 'row-reverse' : 'row',
                backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
                borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
              },
            ]}
          >
            <Ionicons name="bicycle-outline" size={15} color="#ef4444" />
            <Text style={[styles.bikePillText, { color: isDarkMode ? '#fca5a5' : '#dc2626' }]}>
              {`${copy.bikePrefix}: ${motorcycleNumber}`}
            </Text>
          </View>
        ) : null}

        {/* Clean Title & Short Subtitle */}
        <Text style={[styles.title, { color: isDarkMode ? '#f8fafc' : '#0f172a' }]}>
          {displayTitle}
        </Text>
        <Text style={[styles.subtitle, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
          {displaySubtitle}
        </Text>

        {/* Clean Action Button */}
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleDismiss}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>{displayBtnText}</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
    zIndex: 9999,
  },
  sheetCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 20,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
    marginBottom: 8,
  },
  lottieWrap: {
    width: 190,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  lottieAnim: {
    width: 190,
    height: 190,
  },
  bikePill: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 12,
  },
  bikePillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14.5,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 22,
  },
  primaryBtn: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
