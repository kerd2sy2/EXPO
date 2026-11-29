import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Language, ThemeColors } from '../../../../types/delegate';
import { FleetPlateEntry } from '../../../../features/plate-scanner/types/plateScanner.types';
import {
  SaudiMotorcyclePlate,
  toArabicDigits,
  toEnglishDigits,
  convertLettersToBoth,
} from '../../../ui/SaudiMotorcyclePlate';
import { findExactFleetEntry } from '../../../../features/plate-scanner/services/plateFleetRegistry';

interface SelectBikeManualPageProps {
  onSelectPlate: (entry: FleetPlateEntry) => void;
  topOffset: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const COPY: Record<
  Language,
  {
    digitsLabel: string;
    lettersLabel: string;
    digitsPlaceholder: string;
    lettersPlaceholder: string;
    confirmBtn: string;
  }
> = {
  ar: {
    digitsLabel: 'الأرقام',
    lettersLabel: 'الحروف (عربي أو إنجليزي)',
    digitsPlaceholder: 'مثال: 7569',
    lettersPlaceholder: 'مثال: ب ع أو BE',
    confirmBtn: 'اعتماد هذه اللوحة',
  },
  en: {
    digitsLabel: 'Numbers',
    lettersLabel: 'Letters (Arabic or English)',
    digitsPlaceholder: 'e.g. 7569',
    lettersPlaceholder: 'e.g. BE',
    confirmBtn: 'Confirm This Plate',
  },
  ur: {
    digitsLabel: 'نمبر',
    lettersLabel: 'حروف (عربی یا انگلش)',
    digitsPlaceholder: 'مثلاً 7569',
    lettersPlaceholder: 'مثلاً BE',
    confirmBtn: 'اس پلیٹ کی تصدیق کریں',
  },
  bn: {
    digitsLabel: 'নম্বর',
    lettersLabel: 'অক্ষর (আরবি বা ইংরেজি)',
    digitsPlaceholder: 'যেমন: 7569',
    lettersPlaceholder: 'যেমন: BE',
    confirmBtn: 'এই প্লেট নিশ্চিত করুন',
  },
};

export const SelectBikeManualModal: React.FC<SelectBikeManualPageProps> = ({
  onSelectPlate,
  topOffset,
  colors,
  isDarkMode,
  lang,
}) => {
  const labels = COPY[lang] || COPY.ar;
  const digitsInputRef = useRef<any>(null);
  const [manualDigits, setManualDigits] = useState('');
  const [manualLetters, setManualLetters] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const focusTimer = setTimeout(() => digitsInputRef.current?.focus(), 60);
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvt, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const subHide = Keyboard.addListener(hideEvt, () => {
      setKeyboardHeight(0);
    });
    return () => {
      clearTimeout(focusTimer);
      subShow.remove();
      subHide.remove();
    };
  }, []);

  const cleanDigits = toEnglishDigits(manualDigits).replace(/\D/g, '').slice(0, 4);
  const { en: enLetters, ar: arLetters } = convertLettersToBoth(manualLetters);
  const canConfirm = cleanDigits.length >= 1 && enLetters.length >= 1;

  const handleConfirm = () => {
    if (!canConfirm) return;
    const fleetMatch = findExactFleetEntry(cleanDigits, enLetters);
    const entry: FleetPlateEntry = fleetMatch || {
      enDigits: cleanDigits,
      arDigits: toArabicDigits(cleanDigits),
      enLetters: enLetters.toUpperCase(),
      arLetters: arLetters || manualLetters.trim(),
    };
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Keyboard.dismiss();
    onSelectPlate(entry);
  };

  return (
    <View
      style={[
        styles.pageContainer,
        {
          backgroundColor: 'transparent',
          paddingTop: topOffset + 14,
          paddingBottom: keyboardHeight > 0 ? keyboardHeight + 16 : 16,
        },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.plateWrap}>
            <SaudiMotorcyclePlate
              digits={cleanDigits}
              letters={manualLetters}
              editable={false}
              isDarkMode={isDarkMode}
              scale={0.78}
              hidePlaceholders
            />
          </View>

          {/* Left: Numbers (under plate digits) | Right: Letters (under plate letters) */}
          <View style={styles.inputsRow}>
            <View style={styles.digitsInputCol}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {labels.digitsLabel}
              </Text>
              <TextInput
                ref={digitsInputRef}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
                value={manualDigits}
                onChangeText={(val) =>
                  setManualDigits(toEnglishDigits(val).replace(/\D/g, '').slice(0, 4))
                }
                placeholder={labels.digitsPlaceholder}
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                maxLength={4}
                autoFocus
              />
            </View>

            <View style={styles.lettersInputCol}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {labels.lettersLabel}
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
                value={manualLetters}
                onChangeText={(val) => setManualLetters(val.slice(0, 6))}
                placeholder={labels.lettersPlaceholder}
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="characters"
                maxLength={6}
              />
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.confirmBtn,
            {
              backgroundColor: canConfirm
                ? colors.primary
                : isDarkMode
                  ? '#334155'
                  : '#cbd5e1',
            },
          ]}
          disabled={!canConfirm}
          activeOpacity={0.85}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmBtnText}>{labels.confirmBtn}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  pageContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  plateWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  digitsInputCol: {
    flex: 1.35,
  },
  lettersInputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  textInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  confirmBtn: {
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});
