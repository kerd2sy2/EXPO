import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Keyboard,
  Platform,
  StyleSheet,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../../types/delegate';
import { FleetPlateEntry } from '../../../../features/plate-scanner/types/plateScanner.types';
import { searchFleetPlates } from '../../../../features/plate-scanner/services/plateFleetRegistry';
import { SaudiMotorcyclePlate } from '../../../ui/SaudiMotorcyclePlate';

interface SelectBikeSearchPageProps {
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
    placeholder: string;
    hint: string;
    empty: string;
  }
> = {
  ar: {
    placeholder: 'اكتب أرقام اللوحة (مثال: 7569)',
    hint: 'اكتب أرقام اللوحة لتظهر لك وتختارها',
    empty: 'لا توجد لوحة مطابقة لهذا الرقم',
  },
  en: {
    placeholder: 'Type plate numbers (e.g. 7569)',
    hint: 'Type plate numbers to see matching plates',
    empty: 'No matching plate found',
  },
  ur: {
    placeholder: 'پلیٹ نمبر لکھیں (مثلاً 7569)',
    hint: 'پلیٹ دیکھنے کے لیے نمبر لکھیں',
    empty: 'کوئی پلیٹ نہیں ملی',
  },
  bn: {
    placeholder: 'প্লেট নম্বর লিখুন (যেমন: 7569)',
    hint: 'প্লেট দেখতে নম্বর লিখুন',
    empty: 'কোনো মিল প্লেট পাওয়া যায়নি',
  },
};

export const SelectBikeSearchModal: React.FC<SelectBikeSearchPageProps> = ({
  onSelectPlate,
  topOffset,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const searchInputRef = useRef<any>(null);
  const [query, setQuery] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const labels = COPY[lang] || COPY.ar;
  const trimmed = query.trim();

  useEffect(() => {
    const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 60);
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

  const matches = useMemo(
    () => (trimmed.length > 0 ? searchFleetPlates(trimmed, 30) : []),
    [trimmed]
  );

  return (
    <View
      style={[
        styles.pageContainer,
        {
          backgroundColor: 'transparent',
          paddingTop: topOffset + 14,
          paddingBottom: keyboardHeight > 0 ? keyboardHeight + 8 : 16,
        },
      ]}
    >
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
        ]}
      >
        <Ionicons name="search" size={18} color={colors.primary} />
        <TextInput
          ref={searchInputRef}
          style={[
            styles.searchInput,
            { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
          ]}
          value={query}
          onChangeText={setQuery}
          placeholder={labels.placeholder}
          placeholderTextColor={colors.textSecondary}
          autoFocus
          returnKeyType="search"
        />
        {query.length > 0 ? (
          <TouchableOpacity
            onPress={() => setQuery('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {trimmed.length === 0 ? (
        <View style={styles.emptyCenteredWrap}>
          <View style={[styles.inlineHintRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
              {labels.hint}
            </Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item, idx) => `${item.enDigits}-${item.enLetters}-${idx}`}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyCenteredWrap}>
              <View style={[styles.inlineHintRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Ionicons name="alert-circle-outline" size={18} color={colors.textSecondary} />
                <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                  {labels.empty}
                </Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.resultTile,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
              activeOpacity={0.75}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                Keyboard.dismiss();
                onSelectPlate(item);
              }}
            >
              <View style={styles.plateTouchPassThrough} pointerEvents="none">
                <SaudiMotorcyclePlate
                  digits={item.enDigits}
                  letters={item.arLetters}
                  editable={false}
                  isDarkMode={isDarkMode}
                  scale={0.64}
                />
              </View>
              <View style={[styles.pickPill, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="checkmark" size={16} color={colors.primary} />
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  pageContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  searchBox: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 14.5,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 10,
    paddingBottom: 12,
  },
  resultTile: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  plateTouchPassThrough: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCenteredWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inlineHintRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  placeholderText: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
  },
});
