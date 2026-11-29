import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { FleetPlateEntry } from '../types/plateScanner.types';
import { searchFleetPlates } from '../services/plateFleetRegistry';

interface ManualPlateSearchSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectPlate: (entry: FleetPlateEntry) => void;
  isDark: boolean;
  isRTL: boolean;
  lang?: string;
}

const COPY: Record<
  string,
  {
    title: string;
    placeholder: string;
    empty: string;
    hint: string;
  }
> = {
  ar: {
    title: 'بحث عن لوحة الدباب',
    placeholder: 'اكتب الحروف أو الأرقام (مثال: ب ع أو 7569)',
    empty: 'لا توجد لوحة مطابقة للبحث',
    hint: 'اختر اللوحة من القائمة',
  },
  en: {
    title: 'Search Motorcycle Plate',
    placeholder: 'Type letters or digits (e.g. BE or 7569)',
    empty: 'No matching plate found',
    hint: 'Tap a plate to select',
  },
  ur: {
    title: 'موٹرسائیکل پلیٹ تلاش کریں',
    placeholder: 'حروف یا نمبر لکھیں (مثلاً BE یا 7569)',
    empty: 'کوئی پلیٹ نہیں ملی',
    hint: 'فہرست سے پلیٹ منتخب کریں',
  },
  bn: {
    title: 'বাইকের প্লেট খুঁজুন',
    placeholder: 'অক্ষর বা নম্বর লিখুন (যেমন: BE বা 7569)',
    empty: 'কোনো মিল প্লেট পাওয়া যায়নি',
    hint: 'তালিকা থেকে প্লেট নির্বাচন করুন',
  },
};

export const ManualPlateSearchSheet: React.FC<ManualPlateSearchSheetProps> = ({
  visible,
  onClose,
  onSelectPlate,
  isDark,
  isRTL,
  lang = 'ar',
}) => {
  const [query, setQuery] = useState('');
  const labels = COPY[lang] || COPY.ar;

  const matches = useMemo(() => searchFleetPlates(query, 40), [query]);

  if (!visible) return null;

  const sheetBg = isDark ? '#0f172a' : '#ffffff';
  const borderCol = isDark ? '#1e293b' : '#e2e8f0';
  const textPrimary = isDark ? '#f8fafc' : '#0f172a';
  const textSecondary = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#1e293b' : '#f1f5f9';
  const rowBg = isDark ? '#162033' : '#f8fafc';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        style={styles.sheetOuter}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        pointerEvents="box-none"
      >
        <View style={[styles.sheetCard, { backgroundColor: sheetBg, borderColor: borderCol }]}>
          <View style={[styles.handle, { backgroundColor: borderCol }]} />

          <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Text style={[styles.title, { color: textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {labels.title}
            </Text>
          </View>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: inputBg,
                borderColor: borderCol,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Ionicons name="search" size={18} color="#ea580c" />
            <TextInput
              style={[styles.searchInput, { color: textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
              value={query}
              onChangeText={setQuery}
              placeholder={labels.placeholder}
              placeholderTextColor={textSecondary}
              autoFocus
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={18} color={textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>

          <FlatList
            data={matches}
            keyExtractor={(item, idx) => `${item.enDigits}-${item.enLetters}-${idx}`}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="search-outline" size={32} color={textSecondary} />
                <Text style={[styles.emptyText, { color: textSecondary }]}>{labels.empty}</Text>
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.plateRow,
                  {
                    backgroundColor: rowBg,
                    borderColor: borderCol,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
                activeOpacity={0.78}
                onPress={() => {
                  setQuery('');
                  onSelectPlate(item);
                }}
              >
                <View style={styles.bikeIconWrap}>
                  <MaterialCommunityIcons name="bike" size={18} color="#ea580c" />
                </View>

                <View style={[styles.plateTextCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                  <Text style={[styles.plateArText, { color: textPrimary }]}>
                    {item.arDigits}  {item.arLetters}
                  </Text>
                  <Text style={[styles.plateEnText, { color: textSecondary }]}>
                    {item.enDigits}  {item.enLetters}
                  </Text>
                </View>

                <Ionicons
                  name={isRTL ? 'chevron-back' : 'chevron-forward'}
                  size={18}
                  color={textSecondary}
                />
              </TouchableOpacity>
            )}
          />
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheetOuter: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    maxHeight: '78%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    maxHeight: 360,
  },
  listContent: {
    gap: 8,
    paddingBottom: 12,
  },
  plateRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 12,
  },
  bikeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(234, 88, 12, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  plateTextCol: {
    flex: 1,
    gap: 2,
  },
  plateArText: {
    fontSize: 15,
    fontWeight: '800',
  },
  plateEnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
