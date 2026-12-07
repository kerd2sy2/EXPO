import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Modal,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../types/delegate';
import { formatImageUrl } from '../../services/api';
import { toArabicDigits, formatArabicNumber } from '../../utils/formatters';
import { GroceryTransactionItem } from './groceryApi';

export type GroceryFilterType = '' | 'PURCHASE' | 'PAYMENT';

interface GroceryTransactionListProps {
  items: GroceryTransactionItem[];
  filter: GroceryFilterType;
  onChangeFilter: (f: GroceryFilterType) => void;
  canManage: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  onPressPhoto: (url: string) => void;
  onEdit: (item: GroceryTransactionItem) => void;
  onDelete: (item: GroceryTransactionItem) => void;
}

const SAUDI_RIYAL_ICON = require('../../../assets/images/symbols/saudi_riyal.webp');

const formatRiyadhDateTime = (iso?: string, fallbackDate?: string): string => {
  if (iso) {
    const parsed = Date.parse(iso);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed + 3 * 60 * 60 * 1000);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      const h24 = d.getUTCHours();
      const mins = String(d.getUTCMinutes()).padStart(2, '0');
      const period = h24 >= 12 ? 'م' : 'ص';
      const h12 = h24 % 12 || 12;
      return `${toArabicDigits(h12)}:${toArabicDigits(mins)} ${period} • ${toArabicDigits(`${y}-${m}-${day}`)}`;
    }
  }
  return toArabicDigits(fallbackDate || '');
};

export const GroceryTransactionList: React.FC<GroceryTransactionListProps> = ({
  items,
  filter,
  onChangeFilter,
  canManage,
  colors,
  isDarkMode,
  onPressPhoto,
  onEdit,
  onDelete,
}) => {
  const [actionItem, setActionItem] = useState<GroceryTransactionItem | null>(null);

  const iconInk = isDarkMode ? '#F5F5F5' : '#212121';
  const orangeTint = isDarkMode ? 'rgba(255, 141, 76, 0.15)' : '#fff1e6';
  const greenTint = isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#dcfce7';
  const redTint = isDarkMode ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2';
  const segmentBg = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f1f3f5';
  const dividerColor = isDarkMode ? 'rgba(255, 255, 255, 0.07)' : '#f0f2f5';
  const softSurface = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';

  const filters: { key: GroceryFilterType; label: string }[] = [
    { key: '', label: 'الكل' },
    { key: 'PURCHASE', label: 'بضاعة' },
    { key: 'PAYMENT', label: 'دفع' },
  ];

  const handleLongPress = (item: GroceryTransactionItem) => {
    if (!canManage) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}
    setActionItem(item);
  };

  return (
    <View style={styles.container}>
      {/* Section Header + Compact Segmented Filter */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>سجل الحركات</Text>

        <View style={[styles.segmentWrap, { backgroundColor: segmentBg }]}>
          {filters.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key || 'all'}
                activeOpacity={0.8}
                onPress={() => onChangeFilter(f.key)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Single Unified List Container */}
      <View
        style={[
          styles.listCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="receipt-outline" size={28} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              مفيش حركات متسجلة لسه
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              سجّل أول بضاعة أو دفعة من الزراير اللي فوق
            </Text>
          </View>
        ) : (
          items.map((item, idx) => {
            const isPurchase = item.type === 'PURCHASE';
            const resolvedImg = item.image_url ? formatImageUrl(item.image_url) : null;
            const amountColor = isPurchase ? colors.primary : '#16a34a';
            const methodLabel =
              item.payment_method === 'transfer'
                ? 'تحويل'
                : item.payment_method === 'cash'
                ? 'كاش'
                : '';
            const isLast = idx === items.length - 1;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.78}
                delayLongPress={300}
                onLongPress={() => handleLongPress(item)}
                style={[
                  styles.row,
                  !isLast && { borderBottomWidth: 1, borderBottomColor: dividerColor },
                ]}
              >
                <View style={styles.rowRight}>
                  <View
                    style={[
                      styles.iconBadge,
                      { backgroundColor: isPurchase ? orangeTint : greenTint },
                    ]}
                  >
                    <Ionicons
                      name={isPurchase ? 'basket-outline' : 'cash-outline'}
                      size={18}
                      color={iconInk}
                    />
                  </View>

                  <View style={styles.textCol}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                      {isPurchase
                        ? 'أخدت بضاعة'
                        : `دفعتله${methodLabel ? ` • ${methodLabel}` : ''}`}
                    </Text>
                    {Boolean(item.description) && (
                      <Text style={[styles.rowDesc, { color: colors.textSecondary }]} numberOfLines={1}>
                        {item.description}
                      </Text>
                    )}
                    <Text style={[styles.rowDate, { color: colors.textSecondary }]}>
                      {formatRiyadhDateTime(item.created_at, item.date)}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowLeft}>
                  <View style={styles.amountRow}>
                    <Image
                      source={SAUDI_RIYAL_ICON}
                      style={{ width: 12, height: 12, tintColor: amountColor }}
                      resizeMode="contain"
                    />
                    <Text style={[styles.amountText, { color: amountColor }]}>
                      {isPurchase ? '-' : '+'}
                      {formatArabicNumber(item.amount, 2)}
                    </Text>
                  </View>

                  {resolvedImg && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => onPressPhoto(resolvedImg)}
                    >
                      <Image source={{ uri: resolvedImg }} style={styles.thumb} />
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Compact Long-Press Action Modal (Edit / Delete) */}
      <Modal
        visible={Boolean(actionItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setActionItem(null)}
      >
        <TouchableWithoutFeedback onPress={() => setActionItem(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.actionSheet,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.dragHandle,
                    { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1' },
                  ]}
                />

                {actionItem && (
                  <>
                    <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                      {actionItem.type === 'PURCHASE' ? 'أخدت بضاعة' : 'دفعتله'} •{' '}
                      {formatArabicNumber(actionItem.amount, 2)} ر.س
                    </Text>

                    <View style={styles.sheetActions}>
                      <TouchableOpacity
                        activeOpacity={0.82}
                        onPress={() => {
                          const target = actionItem;
                          setActionItem(null);
                          onEdit(target);
                        }}
                        style={[
                          styles.sheetBtn,
                          { backgroundColor: softSurface, borderColor: colors.border },
                        ]}
                      >
                        <View style={[styles.sheetIconBox, { backgroundColor: orangeTint }]}>
                          <Ionicons name="create-outline" size={18} color={iconInk} />
                        </View>
                        <Text style={[styles.sheetBtnText, { color: colors.textPrimary }]}>
                          تعديل الحركة
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.82}
                        onPress={() => {
                          const target = actionItem;
                          setActionItem(null);
                          onDelete(target);
                        }}
                        style={[
                          styles.sheetBtn,
                          { backgroundColor: softSurface, borderColor: colors.border },
                        ]}
                      >
                        <View style={[styles.sheetIconBox, { backgroundColor: redTint }]}>
                          <Ionicons name="trash-outline" size={18} color="#ef4444" />
                        </View>
                        <Text style={[styles.sheetBtnText, { color: '#ef4444' }]}>
                          حذف الحركة
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 10 },
  sectionHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  segmentWrap: {
    flexDirection: 'row-reverse',
    borderRadius: 11,
    padding: 3,
    gap: 2,
  },
  segmentBtn: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 8 },
  segmentText: { fontSize: 11.5, fontWeight: '700' },
  listCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyBox: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  emptySub: { fontSize: 12, textAlign: 'center' },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, alignItems: 'flex-end', gap: 2 },
  rowTitle: { fontSize: 13.5, fontWeight: '700', textAlign: 'right' },
  rowDesc: { fontSize: 12, textAlign: 'right' },
  rowDate: { fontSize: 10.5 },
  rowLeft: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
  },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  amountText: { fontSize: 14.5, fontWeight: '800' },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#e5e7eb',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 22,
    gap: 14,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  sheetActions: { gap: 10 },
  sheetBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  sheetIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBtnText: { fontSize: 14, fontWeight: '700' },
});
