import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardEvent,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../types/delegate';
import { changeMyPasswordApi, saveCachedUser } from '../../../services/api';
import { normalizePasswordDigits } from './change-password/helpers';

const FORCE_PIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const getForcePinStorageKey = (empId: string) => `@aams_force_pin_last_shown_${empId}`;

interface ForcePinSetupSheetProps {
  employee: EmployeeProfile;
  onUpdateEmployee: (emp: EmployeeProfile) => Promise<void> | void;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    pinLabel: string;
    confirmLabel: string;
    pinPlaceholder: string;
    saveBtn: string;
    laterBtn: string;
    errLen: string;
    errMismatch: string;
    errFail: string;
  }
> = {
  ar: {
    title: 'تعيين كلمة مرور جديدة',
    subtitle: 'أنشئ كلمة سر جديدة مكونة من 4 أرقام فقط (بدون حروف أو رموز)',
    pinLabel: 'كلمة المرور الجديدة (4 أرقام)',
    confirmLabel: 'تأكيد كلمة المرور',
    pinPlaceholder: '••••',
    saveBtn: 'حفظ كلمة المرور',
    laterBtn: 'لاحقاً',
    errLen: 'يجب أن تتكون كلمة المرور من 4 أرقام فقط (بدون حروف أو رموز)',
    errMismatch: 'كلمات المرور غير متطابقة',
    errFail: 'تعذر حفظ كلمة المرور، حاول مرة أخرى',
  },
  en: {
    title: 'Set New 4-Digit Password',
    subtitle: 'Create a new password using 4 numbers only (no letters or symbols)',
    pinLabel: 'New Password (4 digits)',
    confirmLabel: 'Confirm Password',
    pinPlaceholder: '••••',
    saveBtn: 'Save Password',
    laterBtn: 'Later',
    errLen: 'Password must be exactly 4 numbers only (no letters or symbols)',
    errMismatch: 'Passwords do not match',
    errFail: 'Could not save password, please try again',
  },
  ur: {
    title: 'نیا 4 ہندسوں کا پاس ورڈ بنائیں',
    subtitle: 'صرف 4 نمبروں پر مشتمل نیا پاس ورڈ درج کریں (حروف یا علامات کے بغیر)',
    pinLabel: 'نیا پاس ورڈ (4 نمبر)',
    confirmLabel: 'پاس ورڈ کی تصدیق',
    pinPlaceholder: '••••',
    saveBtn: 'پاس ورڈ محفوظ کریں',
    laterBtn: 'بعد میں',
    errLen: 'پاس ورڈ صرف 4 نمبروں پر مشتمل ہونا چاہیے',
    errMismatch: 'پاس ورڈ آپس میں مطابقت نہیں رکھتے',
    errFail: 'پاس ورڈ محفوظ نہیں ہو سکا، دوبارہ کوشش کریں',
  },
  bn: {
    title: 'নতুন ৪ সংখ্যার পাসওয়ার্ড সেট করুন',
    subtitle: 'শুধুমাত্র ৪টি সংখ্যা দিয়ে নতুন পাসওয়ার্ড তৈরি করুন (অক্ষর বা চিহ্ন নয়)',
    pinLabel: 'নতুন পাসওয়ার্ড (৪ সংখ্যা)',
    confirmLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    pinPlaceholder: '••••',
    saveBtn: 'পাসওয়ার্ড সংরক্ষণ করুন',
    laterBtn: 'পরে',
    errLen: 'পাসওয়ার্ড অবশ্যই শুধুমাত্র ৪টি সংখ্যা হতে হবে',
    errMismatch: 'পাসওয়ার্ড মিলছে না',
    errFail: 'পাসওয়ার্ড সংরক্ষণ করা যায়নি, আবার চেষ্টা করুন',
  },
};

export const ForcePinSetupSheet: React.FC<ForcePinSetupSheetProps> = ({
  employee,
  onUpdateEmployee,
  lang,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const insets = useSafeAreaInsets();
  const c = COPY[lang] || COPY.ar;
  const [visible, setVisible] = useState(false);
  const [dismissedThisSession, setDismissedThisSession] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const subHide = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  useEffect(() => {
    if (!employee?.id || employee.must_change_password !== true || dismissedThisSession) {
      setVisible(false);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const storageKey = getForcePinStorageKey(employee.id);

    AsyncStorage.getItem(storageKey)
      .then((lastStr) => {
        if (cancelled) return;
        const lastTs = lastStr ? Number(lastStr) : 0;
        if (lastTs && Date.now() - lastTs < FORCE_PIN_COOLDOWN_MS) {
          setVisible(false);
          return;
        }
        timer = setTimeout(() => {
          if (cancelled) return;
          AsyncStorage.setItem(storageKey, String(Date.now())).catch(() => {});
          setPin('');
          setConfirmPin('');
          setError('');
          setShowPin(false);
          setVisible(true);
        }, 650);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [employee?.id, employee?.must_change_password, dismissedThisSession]);

  const onLater = () => {
    if (saving) return;
    if (employee?.id) {
      AsyncStorage.setItem(getForcePinStorageKey(employee.id), String(Date.now())).catch(() => {});
    }
    setDismissedThisSession(true);
    setVisible(false);
  };

  const clean4Digits = (val: string) =>
    normalizePasswordDigits(val).replace(/[^0-9]/g, '').slice(0, 4);

  const handleSave = async () => {
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError(c.errLen);
      return;
    }
    if (pin !== confirmPin) {
      setError(c.errMismatch);
      return;
    }
    try {
      setSaving(true);
      setError('');
      await changeMyPasswordApi('', pin);
      const updated = { ...employee, must_change_password: false };
      await saveCachedUser(updated);
      await onUpdateEmployee(updated);
      setDismissedThisSession(true);
      setVisible(false);
    } catch (e: any) {
      setError(e?.message || c.errFail);
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const txtAlign = isRTL ? 'right' : 'left';

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onLater}>
      <Pressable
        style={[styles.backdrop, { paddingBottom: keyboardHeight > 0 ? keyboardHeight : 0 }]}
        onPress={saving ? undefined : onLater}
      >
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: keyboardHeight > 0 ? 25 : Math.max(22, insets.bottom + 14),
            },
          ]}
          onPress={() => {}}
        >
            <View style={[styles.handle, { backgroundColor: isDarkMode ? '#334155' : '#cbd5e1' }]} />

            <View style={[styles.headerRow, { flexDirection: rowDir }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.primary + '1c' }]}>
                <Ionicons name="key-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.title, { color: colors.textPrimary, textAlign: txtAlign }]}>{c.title}</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary, textAlign: txtAlign }]}>
                  {c.subtitle}
                </Text>
              </View>
            </View>

            {error ? (
              <View style={[styles.errorBox, { flexDirection: rowDir }]}>
                <Ionicons name="alert-circle" size={16} color="#ef4444" />
                <Text style={[styles.errorText, { textAlign: txtAlign }]}>{error}</Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: colors.textPrimary, textAlign: txtAlign }]}>{c.pinLabel}</Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: rowDir },
              ]}
            >
              <TextInput
                value={pin}
                onChangeText={(v) => {
                  setPin(clean4Digits(v));
                  if (error) setError('');
                }}
                placeholder={c.pinPlaceholder}
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPin}
                style={[styles.input, { color: colors.textPrimary }]}
              />
              <TouchableOpacity onPress={() => setShowPin((s) => !s)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name={showPin ? 'eye-off-outline' : 'eye-outline'} size={19} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.textPrimary, textAlign: txtAlign }]}>{c.confirmLabel}</Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: rowDir },
              ]}
            >
              <TextInput
                value={confirmPin}
                onChangeText={(v) => {
                  setConfirmPin(clean4Digits(v));
                  if (error) setError('');
                }}
                placeholder={c.pinPlaceholder}
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPin}
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={[styles.input, { color: colors.textPrimary }]}
              />
              <Ionicons
                name={confirmPin.length === 4 && confirmPin === pin ? 'checkmark-circle' : 'shield-outline'}
                size={19}
                color={confirmPin.length === 4 && confirmPin === pin ? '#10b981' : colors.textSecondary}
              />
            </View>

            <View style={[styles.actionsRow, { flexDirection: rowDir }]}>
              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}
                style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveBtnText}>{c.saveBtn}</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onLater}
                disabled={saving}
                activeOpacity={0.78}
                style={[styles.laterBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              >
                <Text style={[styles.laterBtnText, { color: colors.textSecondary }]}>{c.laterBtn}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  errorBox: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputBox: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
  },
  actionsRow: {
    gap: 10,
    marginTop: 6,
  },
  saveBtn: {
    flex: 1.7,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  laterBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  laterBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
