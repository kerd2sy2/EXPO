import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../constants/delegateTheme';
import {
  getStoredRefreshToken,
  getStoredToken,
  loadStoredRefreshToken,
  loadStoredToken,
  saveLastCredentialsForBiometrics,
  setBiometricEnabled,
} from '../../../services/api';
import {
  authenticateBiometricOnce,
  markBiometricOptInDismissed,
} from '../../../hooks/auth/biometricGuard';

export interface BiometricOptInModalProps {
  visible: boolean;
  employee: EmployeeProfile;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    enableBtn: string;
    declineBtn: string;
    promptTitle: string;
    cancelLabel: string;
    errorFailed: string;
  }
> = {
  ar: {
    title: 'هل تريد تفعيل البصمة؟',
    subtitle: 'فعّل الدخول بالبصمة لتسجيل الدخول بسرعة وأمان في المرات القادمة دون إدخال كلمة المرور.',
    enableBtn: 'تفعيل البصمة',
    declineBtn: 'لا شكراً',
    promptTitle: 'تأكيد البصمة لتفعيل الدخول السريع',
    cancelLabel: 'إلغاء',
    errorFailed: 'تعذر التحقق من البصمة، يمكنك المحاولة مرة أخرى أو التخطي.',
  },
  en: {
    title: 'Enable Biometric Login?',
    subtitle: 'Turn on fingerprint or face unlock for faster, secure sign-in without typing your password.',
    enableBtn: 'Enable Biometrics',
    declineBtn: 'No Thanks',
    promptTitle: 'Confirm biometrics to enable quick login',
    cancelLabel: 'Cancel',
    errorFailed: 'Biometric verification did not complete. Try again or skip.',
  },
  ur: {
    title: 'کیا آپ بائیو میٹرک فعال کرنا چاہتے ہیں؟',
    subtitle: 'اگلی بار پاس ورڈ درج کیے بغیر تیز اور محفوظ لاگ ان کے لیے فنگر پرنٹ یا فیس آئی ڈی فعال کریں۔',
    enableBtn: 'بائیو میٹرک فعال کریں',
    declineBtn: 'نہیں شکریہ',
    promptTitle: 'فوری لاگ ان کے لیے بائیو میٹرک کی تصدیق کریں',
    cancelLabel: 'منسوخ',
    errorFailed: 'بائیو میٹرک کی تصدیق مکمل نہیں ہو سکی، دوبارہ کوشش کریں یا چھوڑ دیں۔',
  },
  bn: {
    title: 'বায়োমেট্রিক লগইন সক্রিয় করবেন?',
    subtitle: 'পাসওয়ার্ড ছাড়াই দ্রুত ও নিরাপদ লগইনের জন্য ফিঙ্গারপ্রিন্ট বা ফেস আনলক চালু করুন।',
    enableBtn: 'বায়োমেট্রিক চালু করুন',
    declineBtn: 'না, ধন্যবাদ',
    promptTitle: 'দ্রুত লগইন চালু করতে বায়োমেট্রিক নিশ্চিত করুন',
    cancelLabel: 'বাতিল',
    errorFailed: 'বায়োমেট্রিক যাচাই সম্পূর্ণ হয়নি। আবার চেষ্টা করুন অথবা এড়িয়ে যান।',
  },
};

export const BiometricOptInModal: React.FC<BiometricOptInModalProps> = ({
  visible,
  employee,
  lang,
  colors,
  isDarkMode,
  isRTL,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const c = COPY[lang] || COPY.ar;
  const [enabling, setEnabling] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!visible) return null;

  const handleDecline = async () => {
    if (enabling) return;
    await markBiometricOptInDismissed();
    onClose();
  };

  const handleEnable = async () => {
    if (enabling) return;
    setEnabling(true);
    setErrorMsg('');
    try {
      const result = await authenticateBiometricOnce({
        promptMessage: c.promptTitle,
        cancelLabel: c.cancelLabel,
        disableDeviceFallback: false,
      });

      if (result.success) {
        const token = getStoredToken() || (await loadStoredToken());
        const refreshToken =
          getStoredRefreshToken() || (await loadStoredRefreshToken()) || token || undefined;
        if (token) {
          const empAny = employee as any;
          const resolvedId = String(
            employee.national_id ||
              empAny.username ||
              employee.phone ||
              empAny.email ||
              employee.id ||
              'user'
          );
          await saveLastCredentialsForBiometrics(resolvedId, token, employee, refreshToken);
        }
        await setBiometricEnabled(true);
        await markBiometricOptInDismissed();
        onClose();
      } else {
        setErrorMsg(c.errorFailed);
      }
    } catch {
      setErrorMsg(c.errorFailed);
    } finally {
      setEnabling(false);
    }
  };

  const iconColor = isDarkMode ? '#F5F5F5' : '#212121';
  const iconBoxBg = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#FFF1E6';
  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleDecline}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleDecline} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: Math.max(24, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: isDarkMode ? '#334155' : '#cbd5e1' }]} />

          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Ionicons name="finger-print" size={34} color={iconColor} />
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>{c.title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{c.subtitle}</Text>

          {errorMsg ? (
            <View style={[styles.errorBox, { flexDirection: rowDir }]}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left' }]}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          <View style={styles.actionsCol}>
            <TouchableOpacity
              style={[styles.primaryBtn, AAMS_BUTTON_GRADIENT, enabling && { opacity: 0.72 }]}
              onPress={handleEnable}
              disabled={enabling}
              activeOpacity={0.85}
            >
              {enabling ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                  <Ionicons name="finger-print" size={20} color="#ffffff" />
                  <Text style={styles.primaryBtnText}>{c.enableBtn}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
              onPress={handleDecline}
              disabled={enabling}
              activeOpacity={0.78}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
                {c.declineBtn}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    alignItems: 'center',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    marginBottom: 18,
  },
  iconBox: {
    width: 68,
    height: 68,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  errorBox: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.32)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  actionsCol: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnRow: {
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
