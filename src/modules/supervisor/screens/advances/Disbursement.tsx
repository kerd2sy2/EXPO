import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../../../types/delegate';
import { apiRequest } from '../../../../services/api';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';

interface AdvanceDisbursementItem {
  id: string;
  employee_id: string;
  employee_name?: string;
  national_id?: string;
  type: string;
  amount?: number | null;
  notes?: string;
  status: string;
  approved_by_name?: string;
  disbursement_at?: string;
  disbursed_by_name?: string;
  disbursed_at?: string;
  created_at: string;
}

interface AdvanceDisbursementScreenProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onScroll?: (event: any) => void;
}

let cachedAdvanceDisbursements: AdvanceDisbursementItem[] = [];

export const AdvanceDisbursementScreen: React.FC<AdvanceDisbursementScreenProps> = React.memo(({
  colors,
  isDarkMode,
  isRTL,
  onScroll,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const [items, setItems] = useState<AdvanceDisbursementItem[]>(cachedAdvanceDisbursements);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'approved' | 'disbursed'>('approved');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAdvances = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const res: any = await apiRequest('/investigations', { method: 'GET', timeoutMs: 12000 });
      const list: AdvanceDisbursementItem[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      const advs = list.filter(
        (x) =>
          (x.type === 'advance' || x.type === 'internet_advance') &&
          (x.status === 'approved' || x.status === 'disbursed')
      );
      cachedAdvanceDisbursements = advs;
      setItems(advs);
    } catch {
      // keep previous list
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAdvances(false);
  }, [loadAdvances]);

  const filtered = useMemo(
    () => items.filter((x) => x.status === filter),
    [items, filter]
  );

  const awaitingCount = useMemo(
    () => items.filter((x) => x.status === 'approved').length,
    [items]
  );
  const disbursedCount = useMemo(
    () => items.filter((x) => x.status === 'disbursed').length,
    [items]
  );

  const handleMarkDisbursed = async (item: AdvanceDisbursementItem) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      await apiRequest(`/investigations/${item.id}/disburse`, {
        method: 'POST',
        timeoutMs: 12000,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBottomAlert({
        type: 'success',
        title: 'تم صرف السلفة بنجاح',
        message: `تم تأكيد صرف ${Number(item.amount || 0).toLocaleString('en-US')} ريال للمندوب ${item.employee_name || ''} وإرسال إشعار له وخصمها من راتبه المتوقع.`,
        autoCloseMs: 2800,
      });
      await loadAdvances(true);
    } catch (err: any) {
      showBottomAlert({
        type: 'error',
        title: 'تعذر الصرف',
        message: err?.message || 'حدث خطأ أثناء تأكيد صرف السلفة',
        autoCloseMs: 2500,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent', paddingTop: 76 }}>
      <View style={[styles.tabsRow, { flexDirection: rowDir }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setFilter('approved')}
          style={[
            styles.tabPill,
            {
              backgroundColor: filter === 'approved' ? colors.primary : colors.card,
              borderColor: filter === 'approved' ? colors.primary : colors.border,
            },
          ]}
        >
          <Text style={[styles.tabText, { color: filter === 'approved' ? '#ffffff' : colors.textPrimary }]}>
            بانتظار الصرف ({awaitingCount})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setFilter('disbursed')}
          style={[
            styles.tabPill,
            {
              backgroundColor: filter === 'disbursed' ? '#059669' : colors.card,
              borderColor: filter === 'disbursed' ? '#059669' : colors.border,
            },
          ]}
        >
          <Text style={[styles.tabText, { color: filter === 'disbursed' ? '#ffffff' : colors.textPrimary }]}>
            تم الصرف ({disbursedCount})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          filtered.length === 0 && { flexGrow: 1, justifyContent: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAdvances(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={76}
          />
        }
      >
        {filtered.length === 0 ? (
          <EmptyStateView
            title={filter === 'approved' ? 'لا توجد سلف بانتظار الصرف' : 'لا توجد سلف مصروفة بعد'}
            subtitle={filter === 'approved' ? 'تم صرف جميع السلف المعتمدة حالياً' : 'ستظهر السلف المصروفة هنا بعد تسليمها'}
            colors={colors}
          />
        ) : (
          filtered.map((item) => {
            const amt = Number(item.amount || 0);
            const isBusy = busyId === item.id;
            const isDisbursed = item.status === 'disbursed';
            return (
              <View
                key={item.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.cardHeader, { flexDirection: rowDir }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.empName, { color: colors.textPrimary, textAlign }]}>
                      {item.employee_name || 'مندوب'}
                    </Text>
                    <Text style={[styles.subText, { color: colors.textSecondary, textAlign }]}>
                      {item.type === 'internet_advance' ? 'سلفة إنترنت' : 'سلفة مالية'}
                      {item.approved_by_name ? ` • موافقة: ${item.approved_by_name}` : ''}
                    </Text>
                  </View>
                  <View style={[styles.amountBadge, { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.16)' : '#ecfdf5' }]}>
                    <Text style={styles.amountText}>{amt.toLocaleString('en-US')} ر.س</Text>
                  </View>
                </View>

                {!!item.disbursement_at && (
                  <View style={[styles.metaRow, { flexDirection: rowDir }]}>
                    <Ionicons name="calendar-outline" size={15} color="#2563eb" />
                    <Text style={[styles.metaText, { color: '#2563eb', textAlign }]}>
                      موعد الصرف: {item.disbursement_at.replace('T', ' ')}
                    </Text>
                  </View>
                )}

                {!!item.notes && (
                  <Text style={[styles.notesText, { color: colors.textSecondary, textAlign }]}>
                    {item.notes}
                  </Text>
                )}

                {isDisbursed ? (
                  <View style={[styles.doneBanner, { flexDirection: rowDir, backgroundColor: isDarkMode ? 'rgba(16,185,129,0.14)' : '#ecfdf5' }]}>
                    <Ionicons name="checkmark-done-circle" size={18} color="#059669" />
                    <Text style={styles.doneText}>
                      تم الصرف بواسطة: {item.disbursed_by_name || 'المشرف'}
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.82}
                    disabled={Boolean(busyId)}
                    onPress={() => handleMarkDisbursed(item)}
                    style={[styles.disburseBtn, { backgroundColor: '#059669', opacity: busyId && !isBusy ? 0.6 : 1 }]}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Ionicons name="checkmark-circle" size={18} color="#ffffff" />
                    )}
                    <Text style={styles.disburseBtnText}>
                      {isBusy ? 'جاري التأكيد...' : 'تم الصرف'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  tabsRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  tabPill: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '800',
  },
  listContent: {
    padding: 16,
    paddingBottom: 16,
    flexGrow: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  empName: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  subText: {
    fontSize: 12,
    marginTop: 2,
  },
  amountBadge: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  amountText: {
    color: '#059669',
    fontSize: 15,
    fontWeight: '800',
  },
  metaRow: {
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  metaText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  notesText: {
    fontSize: 12.5,
    marginTop: 6,
  },
  doneBanner: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  doneText: {
    color: '#059669',
    fontSize: 12.5,
    fontWeight: '700',
  },
  disburseBtn: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disburseBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
