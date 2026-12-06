import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { ThemeColors } from '../../../../../types/delegate';
import { CustodyExpenseItem } from '../../../../../shared/services/custodyApi';
import { formatImageUrl } from '../../../../../services/api';
import { toArabicDigits, formatArabicNumber, getFirstTwoNames } from '../../../../../utils/formatters';

export interface ExpenseCardProps {
  item: CustodyExpenseItem;
  idx: number;
  totalCount: number;
  catObj: { key: string; label: string; icon: string; color: string; bg: string };
  fullImg: string | null;
  timeStr: string;
  dateStr: string;
  authorName?: string;
  isReorderMode: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  onPressDetails: () => void;
  onLongPressAction: () => void;
  onPreviewImage: (url: string) => void;
  onOpenReorderModal: (item: CustodyExpenseItem, idx: number) => void;
}

const ExpenseCardComponent: React.FC<ExpenseCardProps> = ({
  item,
  idx,
  totalCount,
  catObj,
  fullImg,
  timeStr,
  dateStr,
  authorName,
  isReorderMode,
  colors,
  isDarkMode,
  onPressDetails,
  onLongPressAction,
  onPreviewImage,
  onOpenReorderModal,
}) => {
  const resolvedAuthor =
    authorName ||
    getFirstTwoNames(item.created_by_name || item.created_by_username);

  return (
    <View
      style={[
        styles.invoiceCard,
        {
          backgroundColor: isReorderMode
            ? isDarkMode
              ? '#43140718'
              : '#fff7ed'
            : item.is_excluded
            ? isDarkMode ? '#1e293b88' : '#f8fafc'
            : colors.card,
          borderColor: isReorderMode
            ? '#f97316'
            : item.is_excluded
            ? '#f59e0b88'
            : colors.border,
          borderWidth: isReorderMode ? 1.5 : item.is_excluded ? 1.2 : 1,
          opacity: item.is_excluded ? 0.88 : 1,
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() => {
          if (isReorderMode) {
            onOpenReorderModal(item, idx);
          } else {
            onPressDetails();
          }
        }}
        onLongPress={() => {
          if (!isReorderMode) {
            onLongPressAction();
          }
        }}
      >
        {/* Top: Icon + Category + Date & Time Stamp + (Optional Reorder Button in Reorder Mode) + Thumbnail */}
        <View style={styles.invoiceCardTop}>
          <View style={styles.invoiceLeftInfo}>
            <View style={[styles.catBadge, { backgroundColor: catObj.bg }]}>
              <Ionicons name={catObj.icon as any} size={18} color={catObj.color} />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.invoiceCategory, { color: colors.textPrimary }]}>
                {catObj.label}
              </Text>
              <View style={styles.timestampRow}>
                <Ionicons name="time-outline" size={11} color={colors.textSecondary} />
                <Text style={[styles.invoiceTime, { color: colors.textSecondary }]}>
                  {timeStr} • {toArabicDigits(dateStr)}
                </Text>
              </View>
            </View>
          </View>

          {/* Right side: Reorder Button (Only in Reorder Mode) OR Thumbnail */}
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
            {isReorderMode ? (
              <TouchableOpacity
                style={[
                  styles.reorderCardPillBtn,
                  {
                    backgroundColor: isDarkMode ? '#431407' : '#fff7ed',
                    borderColor: '#f97316',
                  },
                ]}
                onPress={() => onOpenReorderModal(item, idx)}
                activeOpacity={0.8}
              >
                <Feather name="edit-3" size={13} color="#ea580c" style={{ marginLeft: 4 }} />
                <Text style={[styles.reorderCardPillText, { color: '#ea580c' }]}>
                  الكرت #{toArabicDigits(idx + 1)}
                </Text>
              </TouchableOpacity>
            ) : null}

            {/* Thumbnail in corner if attached */}
            {fullImg ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  onPreviewImage(fullImg);
                }}
                style={styles.cardHeaderThumbBtn}
                activeOpacity={0.8}
                disabled={isReorderMode}
              >
                <ExpoImage
                  source={{ uri: fullImg }}
                  style={styles.cardHeaderThumbImg}
                  cachePolicy="memory-disk"
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Middle: Statement / Description & Export Number */}
        <View style={styles.invoiceCardMiddle}>
          <View style={styles.invoiceRecipientRow}>
            <Ionicons name="document-text-outline" size={13} color="#ea580c" />
            <Text style={[styles.invoiceRecipientText, { color: colors.textPrimary }]} numberOfLines={2}>
              البيان: {item.recipient_name || '—'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            {item.export_number ? (
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 5 }}>
                <Ionicons name="barcode-outline" size={13} color="#ea580c" />
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#ea580c' }}>
                  رقم الوارد: {item.export_number}
                </Text>
              </View>
            ) : <View />}

            {item.is_excluded ? (
              <View
                style={{
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: isDarkMode ? '#78350f33' : '#fef3c7',
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: '#f59e0b',
                }}
              >
                <Ionicons name="eye-off-outline" size={12} color="#d97706" />
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#b45309' }}>
                  مستبعدة من الحسابات
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Bottom: Amount Badge + Attachment indicator / Reorder Action Prompt */}
        <View style={styles.invoiceCardBottom}>
          <View style={styles.amountPill}>
            <Text style={styles.amountPillVal}>
              {formatArabicNumber(item.amount, 2)}
            </Text>
            <Image
              source={require('../../../../../../assets/images/symbols/saudi_riyal.webp')}
              style={{ width: 13, height: 13, tintColor: '#ea580c', marginLeft: 4 }}
              resizeMode="contain"
            />
          </View>

          {isReorderMode ? (
            <TouchableOpacity
              style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}
              onPress={() => onOpenReorderModal(item, idx)}
              activeOpacity={0.7}
            >
              <Ionicons name="create-outline" size={14} color="#ea580c" />
              <Text style={{ fontSize: 11, color: '#ea580c', fontWeight: '800' }}>
                اضغط لتحديد رقم الترتيب
              </Text>
            </TouchableOpacity>
          ) : fullImg ? (
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}>
              <Ionicons name="image" size={13} color="#ea580c" />
              <Text style={{ fontSize: 11, color: '#ea580c', fontWeight: '700' }}>مرفق فاتورة</Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}>
              <Ionicons name="receipt-outline" size={12} color={colors.textSecondary} />
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>لا يوجد مرفق لهذا الإيصال</Text>
            </View>
          )}
        </View>

        {/* Very Bottom: Author */}
        {resolvedAuthor ? (
          <View style={styles.invoiceCardFooter}>
            <Ionicons name="person-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.invoiceAuthorText, { color: colors.textSecondary }]} numberOfLines={1}>
              الكاتب: <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{resolvedAuthor}</Text>
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </View>
  );
};

export const ExpenseCard = React.memo(ExpenseCardComponent);

const styles = StyleSheet.create({
  invoiceCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  invoiceCardTop: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  invoiceLeftInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  catBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  invoiceCategory: {
    fontSize: 13,
    fontWeight: '800',
  },
  timestampRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  invoiceTime: {
    fontSize: 10,
    fontWeight: '600',
  },
  reorderCardPillBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  reorderCardPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cardHeaderThumbBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f97316',
  },
  cardHeaderThumbImg: {
    width: '100%',
    height: '100%',
  },
  invoiceCardMiddle: {
    marginBottom: 10,
  },
  invoiceRecipientRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
  },
  invoiceRecipientText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  invoiceCardFooter: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.08)',
  },
  invoiceAuthorText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
  },
  invoiceCardBottom: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.08)',
    paddingTop: 8,
  },
  amountPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  amountPillVal: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ea580c',
  },
});
