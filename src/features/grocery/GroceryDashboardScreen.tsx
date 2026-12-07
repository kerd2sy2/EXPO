import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Image,
  Alert,
  Animated,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmployeeProfile, ThemeColors } from '../../types/delegate';
import { resolveEffectiveBranchId } from '../../services/api';
import {
  CoinovaHeaderBackdrop,
  CoinovaAmbientScrollWash,
} from '../../components/common/CoinovaHeaderBackdrop';
import {
  useCollapsibleHomeHeader,
  HOME_HEADER_HEIGHT,
} from '../../hooks/app/useCollapsibleHomeHeader';
import {
  groceryService,
  GrocerySummary,
  GroceryTransactionItem,
  GroceryTransactionType,
  hasGroceryManagePermission,
} from './groceryApi';
import { GrocerySummaryCard } from './GrocerySummaryCard';
import { GroceryTransactionList, GroceryFilterType } from './GroceryTransactionList';
import { GroceryTransactionModal } from './GroceryTransactionModal';

interface GroceryDashboardScreenProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  topInset: number;
  onBack: () => void;
}

const EMPTY_SUMMARY: GrocerySummary = {
  total_purchases: 0,
  total_payments: 0,
  balance_owed: 0,
  transaction_count: 0,
};

export const GroceryDashboardScreen: React.FC<GroceryDashboardScreenProps> = ({
  employee,
  colors,
  isDarkMode,
  topInset,
  onBack,
}) => {
  const [summary, setSummary] = useState<GrocerySummary>(EMPTY_SUMMARY);
  const [items, setItems] = useState<GroceryTransactionItem[]>([]);
  const [filter, setFilter] = useState<GroceryFilterType>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<GroceryTransactionType>('PURCHASE');
  const [editingItem, setEditingItem] = useState<GroceryTransactionItem | null>(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const canManage = hasGroceryManagePermission(employee);
  const branchId = resolveEffectiveBranchId(employee) || undefined;
  const fgColor = isDarkMode ? '#f5f5f5' : '#212121';
  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(
    'grocery' as any
  );

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await groceryService.list(filter, branchId);
        setSummary(res.summary);
        setItems(res.transactions);
      } catch (err: any) {
        setErrorMsg(err?.message || 'معرفناش نحمّل حساب البقالة، جرّب تاني');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filter, branchId]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const openCreateModal = (type: GroceryTransactionType) => {
    setEditingItem(null);
    setModalMode(type);
    setModalVisible(true);
  };

  const openEditModal = (item: GroceryTransactionItem) => {
    setEditingItem(item);
    setModalMode(item.type);
    setModalVisible(true);
  };

  const handleSubmit = async (data: {
    type: GroceryTransactionType;
    amount: number;
    payment_method?: 'cash' | 'transfer';
    description: string;
    image_url?: string;
  }) => {
    setSubmitting(true);
    try {
      if (editingItem) {
        await groceryService.update(editingItem.id, data);
      } else {
        await groceryService.create(data);
      }
      setModalVisible(false);
      setEditingItem(null);
      await loadData(true);
    } catch (err: any) {
      Alert.alert('تنبيه', err?.message || 'معرفناش نحفظ الحركة — اتأكد من النت وجرّب تاني');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (item: GroceryTransactionItem) => {
    Alert.alert('تأكيد الحذف', 'متأكد إنك عايز تمسح الحركة دي من حساب البقالة؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: async () => {
          try {
            await groceryService.remove(item.id);
            await loadData(true);
          } catch (err: any) {
            Alert.alert('خطأ', err?.message || 'معرفناش نمسح الحركة');
          }
        },
      },
    ]);
  };

  const totalHeaderHeight = topInset + HOME_HEADER_HEIGHT;

  return (
    <View style={styles.screen}>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />

      <Animated.View
        style={[
          styles.floatingHeader,
          {
            height: totalHeaderHeight,
            paddingTop: topInset,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <Animated.View style={[styles.appHeader, { opacity: headerContentOpacity }]}>
          <View style={styles.subPageHeaderRow}>
            <TouchableOpacity
              style={styles.headerBackBtn}
              onPress={onBack}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.65}
            >
              <Ionicons name="arrow-forward" size={24} color={fgColor} />
            </TouchableOpacity>

            <View style={styles.subPageTitleContainer}>
              <Text style={[styles.subPageHeaderTitle, { color: fgColor }]} numberOfLines={1}>
                حساب البقالة
              </Text>
            </View>
          </View>
        </Animated.View>
      </Animated.View>

      {loading && items.length === 0 ? (
        <View style={[styles.loaderWrap, { paddingTop: totalHeaderHeight }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          onScroll={handleHomeScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: totalHeaderHeight + 16 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              progressViewOffset={totalHeaderHeight}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressBackgroundColor={colors.card}
            />
          }
        >
          {errorMsg && (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.errorBg, borderColor: colors.border },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={18} color={colors.errorText} />
              <Text style={[styles.errorBannerText, { color: colors.errorText }]}>
                {errorMsg}
              </Text>
            </View>
          )}

          <GrocerySummaryCard
            summary={summary}
            colors={colors}
            isDarkMode={isDarkMode}
            onPressAction={openCreateModal}
          />

          <GroceryTransactionList
            items={items}
            filter={filter}
            onChangeFilter={setFilter}
            canManage={canManage}
            colors={colors}
            isDarkMode={isDarkMode}
            onPressPhoto={setPreviewPhotoUrl}
            onEdit={openEditModal}
            onDelete={handleDelete}
          />
        </ScrollView>
      )}

      <GroceryTransactionModal
        visible={modalVisible}
        mode={modalMode}
        editingItem={editingItem}
        colors={colors}
        isDarkMode={isDarkMode}
        submitting={submitting}
        onClose={() => {
          setModalVisible(false);
          setEditingItem(null);
        }}
        onSubmit={handleSubmit}
      />

      <Modal
        visible={Boolean(previewPhotoUrl)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewPhotoUrl(null)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPreviewPhotoUrl(null)}
          style={styles.photoModalBackdrop}
        >
          {previewPhotoUrl && (
            <Image
              source={{ uri: previewPhotoUrl }}
              style={styles.photoModalImg}
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    backgroundColor: 'transparent',
    elevation: 0,
  },
  appHeader: {
    flex: 1,
    borderBottomWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subPageHeaderRow: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  headerBackBtn: {
    width: 36,
    height: 36,
    backgroundColor: 'transparent',
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActionBtn: {
    width: 38,
    height: 38,
    backgroundColor: 'transparent',
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subPageTitleContainer: { flex: 1, alignItems: 'flex-end', justifyContent: 'center' },
  subPageHeaderTitle: { fontSize: 18, fontWeight: '800', textAlign: 'right' },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: 16, gap: 14, paddingBottom: 32 },
  errorBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorBannerText: { flex: 1, fontSize: 12.5, fontWeight: '600', textAlign: 'right' },
  photoModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  photoModalImg: { width: '100%', height: '82%', borderRadius: 12 },
});
