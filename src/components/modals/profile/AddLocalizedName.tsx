import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../types/delegate';
import { setMyLocalizedNameApi } from '../../../services/api';

interface AddLocalizedNameSheetProps {
  visible: boolean;
  lang: Language;
  initialName?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
  onSaved: (updatedLocalizedNamesJson: string) => void;
}

const SHEET_COPY: Record<
  Language,
  { title: string; subtitle: string; placeholder: string; saveBtn: string; errEmpty: string; errFail: string }
> = {
  ar: {
    title: 'اكتب اسمك',
    subtitle: 'أدخل اسمك ليظهر بجانب صورتك الشخصية',
    placeholder: 'اكتب اسمك هنا...',
    saveBtn: 'حفظ الاسم',
    errEmpty: 'يرجى كتابة الاسم أولاً',
    errFail: 'تعذر حفظ الاسم، حاول مرة أخرى',
  },
  en: {
    title: 'Write your name in English',
    subtitle: 'Your name will be saved and shown beside your photo',
    placeholder: 'Enter your full name in English...',
    saveBtn: 'Save Name',
    errEmpty: 'Please enter your name first',
    errFail: 'Could not save name, please try again',
  },
  ur: {
    title: 'اپنا نام اردو میں لکھیں',
    subtitle: 'آپ کا نام محفوظ ہو کر آپ کی تصویر کے ساتھ ظاہر ہوگا',
    placeholder: 'اپنا مکمل نام اردو میں لکھیں...',
    saveBtn: 'نام محفوظ کریں',
    errEmpty: 'براہ کرم پہلے اپنا نام لکھیں',
    errFail: 'نام محفوظ نہیں ہو سکا، دوبارہ کوشش کریں',
  },
  bn: {
    title: 'বাংলায় আপনার নাম লিখুন',
    subtitle: 'আপনার নাম সংরক্ষিত হবে এবং ছবির পাশে দেখাবে',
    placeholder: 'বাংলায় আপনার পূর্ণ নাম লিখুন...',
    saveBtn: 'নাম সংরক্ষণ করুন',
    errEmpty: 'অনুগ্রহ করে প্রথমে আপনার নাম লিখুন',
    errFail: 'নাম সংরক্ষণ করা যায়নি, আবার চেষ্টা করুন',
  },
};

export const AddLocalizedNameSheet: React.FC<AddLocalizedNameSheetProps> = ({
  visible,
  lang,
  initialName = '',
  colors,
  isDarkMode,
  isRTL,
  onClose,
  onSaved,
}) => {
  const insets = useSafeAreaInsets();
  const [nameInput, setNameInput] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const c = SHEET_COPY[lang] || SHEET_COPY.en;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const subHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setNameInput(initialName);
      setError('');
    } else {
      setKeyboardHeight(0);
    }
  }, [visible, initialName]);

  const handleSave = async () => {
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setError(c.errEmpty);
      return;
    }
    try {
      setSaving(true);
      setError('');
      const res = await setMyLocalizedNameApi(lang, trimmed);
      onSaved(res.localized_names);
      onClose();
    } catch (e: any) {
      setError(e?.message || c.errFail);
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={saving ? undefined : onClose}>
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                marginBottom: Platform.OS === 'android' ? keyboardHeight : 0,
                paddingBottom: keyboardHeight > 0 ? 20 : Math.max(22, insets.bottom + 14),
              },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.handle, { backgroundColor: isDarkMode ? '#334155' : '#cbd5e1' }]} />

            <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.primary + '1c' }]}>
                <Ionicons name="person-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.title, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {c.title}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {c.subtitle}
                </Text>
              </View>
            </View>

            <TextInput
              value={nameInput}
              onChangeText={(v) => {
                setNameInput(v);
                if (error) setError('');
              }}
              placeholder={c.placeholder}
              placeholderTextColor="#94a3b8"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSave}
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: error ? '#ef4444' : colors.inputBorder,
                  color: colors.textPrimary,
                  textAlign: isRTL ? 'right' : 'left',
                },
              ]}
            />

            {error ? <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left' }]}>{error}</Text> : null}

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
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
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
    marginBottom: 16,
  },
  headerRow: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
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
  },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  saveBtn: {
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});
