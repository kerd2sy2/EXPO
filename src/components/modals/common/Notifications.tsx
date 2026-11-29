import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../types/delegate';
import { notificationService, NotificationPortalType } from '../../../services/notifications/notifications';

const CLEARED_BROADCASTS_KEY = '@aams_cleared_broadcast_ids_v1';

interface UnifiedNotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  isUnread: boolean;
  createdAt: string;
  createdMs: number;
  source: 'personal' | 'broadcast';
}

interface NotificationsBottomSheetProps {
  visible: boolean;
  employee: EmployeeProfile;
  portal?: NotificationPortalType;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const SHEET_COPY: Record<
  Language,
  { title: string; clearAll: string; clearing: string; emptyTitle: string; emptySub: string }
> = {
  ar: {
    title: 'الإشعارات',
    clearAll: 'مسح الكل',
    clearing: 'جاري المسح...',
    emptyTitle: 'لا توجد إشعارات',
    emptySub: 'ستظهر هنا كل إشعاراتك وتحديثاتك الجديدة',
  },
  en: {
    title: 'Notifications',
    clearAll: 'Clear All',
    clearing: 'Clearing...',
    emptyTitle: 'No Notifications',
    emptySub: 'Your new alerts and updates will appear here',
  },
  ur: {
    title: 'نوٹیفکیشنز',
    clearAll: 'سب صاف کریں',
    clearing: 'صاف کیا جا رہا ہے...',
    emptyTitle: 'کوئی نوٹیفکیشن نہیں',
    emptySub: 'آپ کے نئے الرٹس اور اپ ڈیٹس یہاں ظاہر ہوں گے',
  },
  bn: {
    title: 'বিজ্ঞপ্তি',
    clearAll: 'সব মুছুন',
    clearing: 'মুছে ফেলা হচ্ছে...',
    emptyTitle: 'কোনো বিজ্ঞপ্তি নেই',
    emptySub: 'আপনার নতুন আপডেটগুলো এখানে দেখা যাবে',
  },
};

function getNotificationIconMeta(type: string) {
  const t = String(type || '').toUpperCase();
  if (t.includes('APPROVED')) {
    return { icon: 'checkmark-circle-outline' as const, color: '#059669', bg: 'rgba(16, 185, 129, 0.14)' };
  }
  if (t.includes('OIL')) {
    return { icon: 'water-outline' as const, color: '#d97706', bg: 'rgba(245, 158, 11, 0.15)' };
  }
  if (t.includes('VIOLATION') || t.includes('PENALTY')) {
    return { icon: 'alert-circle-outline' as const, color: '#dc2626', bg: 'rgba(239, 68, 68, 0.14)' };
  }
  if (t.includes('BROADCAST')) {
    return { icon: 'megaphone-outline' as const, color: '#ea580c', bg: 'rgba(234, 88, 12, 0.14)' };
  }
  return { icon: 'notifications-outline' as const, color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)' };
}

function formatNotifDate(iso: string, lang: Language): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const NotificationsBottomSheet: React.FC<NotificationsBottomSheetProps> = ({
  visible,
  employee,
  portal = 'mandob',
  onClose,
  onUnreadCountChange,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const copy = SHEET_COPY[lang] || SHEET_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const [items, setItems] = useState<UnifiedNotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [clearing, setClearing] = useState(false);

  const loadNotifications = useCallback(async (isPull = false) => {
    if (!employee?.id) return;
    if (isPull) setRefreshing(true);
    else setLoading(true);

    try {
      const [personal, broadcasts, rawCleared] = await Promise.all([
        notificationService.getPersonalNotifications(portal),
        portal === 'mandob' ? notificationService.getAllBroadcasts(employee.id) : Promise.resolve([]),
        AsyncStorage.getItem(CLEARED_BROADCASTS_KEY).catch(() => null),
      ]);

      const clearedBroadcastIds = new Set<string>(
        rawCleared ? (JSON.parse(rawCleared) as string[]) : []
      );

      const merged: UnifiedNotificationItem[] = [];

      (personal || []).forEach((p) => {
        const ms = p.created_at ? new Date(p.created_at).getTime() : 0;
        merged.push({
          id: `p_${p.id}`,
          title: p.title || copy.title,
          body: p.body || '',
          type: p.type || 'GENERAL',
          isUnread: String(p.status || '').toLowerCase() === 'unread',
          createdAt: p.created_at || '',
          createdMs: isNaN(ms) ? 0 : ms,
          source: 'personal',
        });
      });

      (broadcasts || []).forEach((b) => {
        if (clearedBroadcastIds.has(b.id)) return;
        const ms = b.created_at ? new Date(b.created_at).getTime() : 0;
        merged.push({
          id: `b_${b.id}`,
          title: b.title || copy.title,
          body: b.body || '',
          type: 'BROADCAST',
          isUnread: !b.is_read,
          createdAt: b.created_at || '',
          createdMs: isNaN(ms) ? 0 : ms,
          source: 'broadcast',
        });
      });

      // Strict descending order (newest first)
      merged.sort((a, b) => b.createdMs - a.createdMs);
      setItems(merged);

      // Mark all as read when opening the sheet
      const hasUnread = merged.some((x) => x.isUnread);
      if (hasUnread) {
        onUnreadCountChange?.(0);
        Promise.all([
          notificationService.markAllPersonalNotificationsAsRead(),
          notificationService.markAllAsRead(employee.id),
        ]).catch(() => {});
      } else {
        onUnreadCountChange?.(0);
      }
    } catch {
      // keep existing items on transient failure
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employee?.id, portal, copy.title, onUnreadCountChange]);

  useEffect(() => {
    if (visible) {
      loadNotifications(false);
    }
  }, [visible, loadNotifications]);

  const handleClearAll = async () => {
    if (clearing || items.length === 0) return;
    setClearing(true);
    try {
      const broadcastIdsToHide = items
        .filter((i) => i.source === 'broadcast')
        .map((i) => i.id.replace(/^b_/, ''));

      if (broadcastIdsToHide.length > 0) {
        const existingRaw = await AsyncStorage.getItem(CLEARED_BROADCASTS_KEY).catch(() => null);
        const existingArr: string[] = existingRaw ? JSON.parse(existingRaw) : [];
        const updated = Array.from(new Set([...existingArr, ...broadcastIdsToHide]));
        await AsyncStorage.setItem(CLEARED_BROADCASTS_KEY, JSON.stringify(updated)).catch(() => {});
      }

      await Promise.all([
        notificationService.clearAllPersonalNotifications(),
        notificationService.markAllAsRead(employee.id),
      ]);

      setItems([]);
      onUnreadCountChange?.(0);
    } finally {
      setClearing(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          {items.length > 0 && (
            <View style={[styles.headerRow, { flexDirection: rowDir, justifyContent: 'flex-end' }]}>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={clearing}
                onPress={handleClearAll}
                accessibilityLabel={copy.clearAll}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={[
                  styles.clearIconBtn,
                  {
                    backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
                    borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                  },
                ]}
              >
                <Ionicons name="trash-outline" size={18} color="#dc2626" />
              </TouchableOpacity>
            </View>
          )}

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled
            bounces={true}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadNotifications(true)}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
          >
            {items.length === 0 && !loading ? (
              <View style={styles.emptyWrap}>
                <LottieView
                  source={require('../../../../assets/animations/lottie/notifications_empty.lottie')}
                  autoPlay
                  loop
                  style={styles.emptyLottie}
                  resizeMode="contain"
                />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{copy.emptyTitle}</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{copy.emptySub}</Text>
              </View>
            ) : items.length === 0 ? (
              <View style={styles.emptyWrap}>
                <LottieView
                  source={require('../../../../assets/animations/lottie/notifications_empty.lottie')}
                  autoPlay
                  loop
                  style={styles.emptyLottie}
                  resizeMode="contain"
                />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{copy.emptyTitle}</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{copy.emptySub}</Text>
              </View>
            ) : (
              items.map((item) => {
                const meta = getNotificationIconMeta(item.type);
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                        borderColor: item.isUnread ? colors.primary : colors.border,
                        borderWidth: item.isUnread ? 1.5 : 1,
                      },
                    ]}
                  >
                    <View style={[styles.itemIconWrap, { backgroundColor: meta.bg }]}>
                      <Ionicons name={meta.icon} size={20} color={meta.color} />
                    </View>
                    <View style={styles.itemBody}>
                      <View style={[styles.itemTitleRow, { flexDirection: rowDir }]}>
                        <Text
                          style={[styles.itemTitle, { color: colors.textPrimary, textAlign }]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <Text style={[styles.itemDate, { color: colors.textSecondary }]}>
                          {formatNotifDate(item.createdAt, lang)}
                        </Text>
                      </View>
                      {!!item.body && (
                        <Text style={[styles.itemDesc, { color: colors.textSecondary, textAlign }]}>
                          {item.body}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderBottomWidth: 0,
    paddingTop: 10, paddingHorizontal: 16, maxHeight: '82%', minHeight: 340,
  },
  handle: { width: 42, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 8 },
  titleGroup: { alignItems: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '800' },
  clearIconBtn: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  listScroll: { maxHeight: 460 },
  listContent: { paddingBottom: 12, gap: 10 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28, gap: 6 },
  emptyLottie: { width: 165, height: 165, marginBottom: 4 },
  emptyTitle: { fontSize: 15.5, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  itemCard: { borderRadius: 16, borderWidth: 1, padding: 12, alignItems: 'flex-start', gap: 10 },
  itemIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  itemBody: { flex: 1 },
  itemTitleRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  itemTitle: { flex: 1, fontSize: 13.5, fontWeight: '800' },
  itemDate: { fontSize: 11, fontWeight: '600' },
  itemDesc: { fontSize: 12.5, lineHeight: 19 },
});
