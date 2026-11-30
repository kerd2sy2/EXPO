import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';
import { ThemeColors, WorkSession, TabType } from '../../../../types/delegate';
import {
  DelegateWithStatus,
  PendingMaintenanceRequest,
  PendingAdvanceRequest,
} from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { notificationService, PersonalNotificationItem } from '../../../../services/notifications/notifications';
import {
  READ_NOTIFS_KEY,
  CLEARED_NOTIFS_KEY,
  NotificationItem,
  synthesizeNotifications,
} from './notificationsHelpers';
import { notificationsStyles as styles } from './notificationsStyles';
import { NotificationCard } from './NotificationCard';
import { ClearNotificationsModal } from './ClearNotificationsModal';

export type { NotificationItem };

export interface NotificationsScreenProps {
  pendingSessions: WorkSession[];
  workingDelegates: DelegateWithStatus[];
  vehicles: VehicleItem[];
  pendingMaintenance: PendingMaintenanceRequest[];
  pendingAdvances: PendingAdvanceRequest[];
  onNavigateToTab: (tab: TabType, meta?: { sessionId?: string; employeeId?: string }) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onRefresh?: () => void;
  loading?: boolean;
  onReadStatusChange?: (readIds: string[]) => void;
  onRegisterHeaderActions?: (actions: { markAll: () => void; openClearModal: () => void }) => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = React.memo(({
  pendingSessions,
  workingDelegates,
  vehicles,
  pendingMaintenance,
  pendingAdvances,
  onNavigateToTab,
  colors,
  isDarkMode,
  isRTL,
  onRefresh,
  loading = false,
  onReadStatusChange,
  onRegisterHeaderActions,
}) => {
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [clearedIds, setClearedIds] = useState<Set<string>>(new Set());
  const [serverNotifications, setServerNotifications] = useState<PersonalNotificationItem[]>([]);
  const [showClearModal, setShowClearModal] = useState(false);

  const loadServerNotifications = useCallback(async () => {
    try {
      const list = await notificationService.getPersonalNotifications('supervisor');
      setServerNotifications(list);
      const alreadyReadSrvIds = list
        .filter((n) => n.status === 'read')
        .map((n) => `srv_${n.id}`);
      if (alreadyReadSrvIds.length > 0) {
        setReadIds((prev) => {
          const next = new Set(prev);
          alreadyReadSrvIds.forEach((id) => next.add(id));
          return next;
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadServerNotifications();
  }, [loadServerNotifications, pendingSessions.length, workingDelegates.length]);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(READ_NOTIFS_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setReadIds(new Set<string>(parsed));
            onReadStatusChange?.(parsed);
          }
        }
      } catch (err) {
        console.log('[NotificationsScreen] Error loading read notifs:', err);
      }

      try {
        const clearedStored = await AsyncStorage.getItem(CLEARED_NOTIFS_KEY);
        if (clearedStored) {
          const parsedCleared = JSON.parse(clearedStored);
          if (Array.isArray(parsedCleared)) {
            setClearedIds(new Set<string>(parsedCleared));
          }
        }
      } catch (err) {
        console.log('[NotificationsScreen] Error loading cleared notifs:', err);
      }
    })();
  }, [onReadStatusChange]);

  const saveReadIds = useCallback(
    async (updated: Set<string>) => {
      setReadIds(updated);
      const arr = Array.from(updated);
      try {
        await AsyncStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(arr));
        onReadStatusChange?.(arr);
      } catch {}
    },
    [onReadStatusChange]
  );

  const notificationsList = useMemo<NotificationItem[]>(
    () =>
      synthesizeNotifications({
        pendingSessions,
        workingDelegates,
        vehicles,
        pendingMaintenance,
        pendingAdvances,
        serverNotifications,
        clearedIds,
      }),
    [pendingSessions, workingDelegates, vehicles, pendingMaintenance, pendingAdvances, serverNotifications, clearedIds]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    const allIds = new Set(readIds);
    notificationsList.forEach((n) => allIds.add(n.id));
    await saveReadIds(allIds);
    notificationService.markAllPersonalNotificationsAsRead().catch(() => {});
  }, [readIds, notificationsList, saveReadIds]);

  const handleClearAllNotifications = useCallback(async () => {
    const updatedCleared = new Set(clearedIds);
    notificationsList.forEach((n) => updatedCleared.add(n.id));
    setClearedIds(updatedCleared);
    setShowClearModal(false);
    try {
      await AsyncStorage.setItem(CLEARED_NOTIFS_KEY, JSON.stringify(Array.from(updatedCleared)));
    } catch {}
    const allRead = new Set(readIds);
    notificationsList.forEach((n) => allRead.add(n.id));
    await saveReadIds(allRead);
    notificationService.markAllPersonalNotificationsAsRead().catch(() => {});
  }, [clearedIds, notificationsList, readIds, saveReadIds]);

  useEffect(() => {
    if (onRegisterHeaderActions) {
      onRegisterHeaderActions({
        markAll: handleMarkAllAsRead,
        openClearModal: () => setShowClearModal(true),
      });
    }
  }, [onRegisterHeaderActions, handleMarkAllAsRead]);

  const handleNotificationPress = useCallback(
    async (item: NotificationItem) => {
      if (!readIds.has(item.id)) {
        const next = new Set(readIds);
        next.add(item.id);
        await saveReadIds(next);
        if (item.id.startsWith('srv_')) {
          notificationService.markPersonalNotificationAsRead(item.id.slice(4)).catch(() => {});
        }
      }
      onNavigateToTab(item.actionTab, item.actionMeta);
    },
    [readIds, onNavigateToTab, saveReadIds]
  );

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <ModuleErrorBoundary moduleName="سجل التنبيهات" colors={colors} onReset={onRefresh}>
        <FlatList
          data={notificationsList}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ModuleErrorBoundary moduleName={`تنبيه ${item.title}`} colors={colors}>
              <NotificationCard
                item={item}
                isRead={readIds.has(item.id)}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                onPress={handleNotificationPress}
              />
            </ModuleErrorBoundary>
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: 84 },
            notificationsList.length === 0 && styles.listContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => {
                loadServerNotifications();
                onRefresh?.();
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressViewOffset={76}
            />
          }
          ListEmptyComponent={
            <EmptyStateView
              variant="notifications"
              title="لا توجد تنبيهات الآن"
              subtitle="ستصلك هنا أحدث التنبيهات والإشعارات فور وصولها"
              colors={colors}
            />
          }
        />
      </ModuleErrorBoundary>

      <ModuleErrorBoundary
        moduleName="نافذة تنظيف التنبيهات"
        colors={colors}
        onReset={() => setShowClearModal(false)}
      >
        <ClearNotificationsModal
          visible={showClearModal}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onConfirmClear={handleClearAllNotifications}
          onClose={() => setShowClearModal(false)}
        />
      </ModuleErrorBoundary>
    </View>
  );
});
