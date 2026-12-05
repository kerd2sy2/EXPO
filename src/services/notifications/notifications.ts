import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import type * as NotificationsTypes from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, getStoredLanguage } from '../api';

export const isExpoGoRuntime = (): boolean => isRunningInExpoGo();

let cachedNotificationsModule: typeof NotificationsTypes | null | undefined;

export const getNotificationsModule = (): typeof NotificationsTypes | null => {
  if (isExpoGoRuntime()) return null;
  if (cachedNotificationsModule === undefined) {
    try {
      cachedNotificationsModule = require('expo-notifications') as typeof NotificationsTypes;
    } catch {
      cachedNotificationsModule = null;
    }
  }
  return cachedNotificationsModule;
};

let lastInitializedEmployeeId: string | null = null;

import {
  NotificationPortalType,
  filterAndDeduplicatePersonalNotifications,
} from './portalFilter';

export type { NotificationPortalType };
export { filterAndDeduplicatePersonalNotifications };

export interface PersonalNotificationItem {
  id: string;
  branch_id?: string | null;
  admin_id?: string | null;
  employee_id?: string | null;
  title: string;
  body: string;
  image_url?: string;
  type: string;
  status: 'unread' | 'read' | string;
  created_at: string;
  updated_at?: string;
}

export interface BroadcastNotificationItem {
  id: string;
  title: string;
  body: string;
  title_ar?: string;
  title_en?: string;
  title_bn?: string;
  body_ar?: string;
  body_en?: string;
  body_bn?: string;
  image_url?: string;
  target: string;
  branch_id?: string;
  branch_name?: string;
  created_by: string;
  sent_count: number;
  has_poll: boolean;
  poll_question?: string;
  poll_question_ar?: string;
  poll_question_en?: string;
  poll_question_bn?: string;
  agree_count: number;
  disagree_count: number;
  created_at: string;
  is_read: boolean;
  user_vote?: 'AGREE' | 'DISAGREE';
}

/**
 * Returns localized title, body, and poll_question based on the employee's chosen app language
 */
export function getLocalizedBroadcast(item: BroadcastNotificationItem, lang: string = 'ar') {
  let title = item.title;
  let body = item.body;
  let poll_question = item.poll_question;

  if (lang === 'en') {
    title = item.title_en?.trim() || item.title_ar?.trim() || item.title;
    body = item.body_en?.trim() || item.body_ar?.trim() || item.body;
    poll_question = item.poll_question_en?.trim() || item.poll_question_ar?.trim() || item.poll_question;
  } else if (lang === 'bn') {
    title = item.title_bn?.trim() || item.title_ar?.trim() || item.title;
    body = item.body_bn?.trim() || item.body_ar?.trim() || item.body;
    poll_question = item.poll_question_bn?.trim() || item.poll_question_ar?.trim() || item.poll_question;
  } else if (lang === 'ur') {
    title = (item as any).title_ur?.trim() || item.title_ar?.trim() || item.title;
    body = (item as any).body_ur?.trim() || item.body_ar?.trim() || item.body;
    poll_question = (item as any).poll_question_ur?.trim() || item.poll_question_ar?.trim() || item.poll_question;
  } else {
    // Arabic (default)
    title = item.title_ar?.trim() || item.title;
    body = item.body_ar?.trim() || item.body;
    poll_question = item.poll_question_ar?.trim() || item.poll_question;
  }

  return { title, body, poll_question };
}

const bootNotifications = getNotificationsModule();
if (bootNotifications) {
  // Configure notification presentation behavior in the phone
  try {
    bootNotifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (e) {
    console.log('[NotificationService] setNotificationHandler notice:', e);
  }

  // Register interactive survey action buttons for lockscreen and notification shade immediately on load
  try {
    bootNotifications.setNotificationCategoryAsync('POLL_CATEGORY', [
      {
        identifier: 'VOTE_AGREE',
        buttonTitle: 'موافق',
        options: {
          opensAppToForeground: false,
        },
      },
      {
        identifier: 'VOTE_DISAGREE',
        buttonTitle: 'معترض',
        options: {
          opensAppToForeground: false,
        },
      },
    ]);
  } catch (catErr) {
    console.log('[NotificationService] setNotificationCategory startup notice:', catErr);
  }

  // Handle direct interactive notification button taps (Agree / Disagree) from notification shade / lockscreen
  try {
    bootNotifications.addNotificationResponseReceivedListener(async (response) => {
      try {
        const actionId = response.actionIdentifier;
        const data = response.notification.request.content.data as any;
        const broadcastId = data?.broadcastId;
        if (broadcastId && (actionId === 'VOTE_AGREE' || actionId === 'VOTE_DISAGREE')) {
          const voteChoice = actionId === 'VOTE_AGREE' ? 'AGREE' : 'DISAGREE';
          const storedUser = await AsyncStorage.getItem('aams_delegate_user');
          let empId = '';
          if (storedUser) {
            try {
              const parsed = JSON.parse(storedUser);
              empId = parsed.id || '';
            } catch {}
          }
          if (empId) {
            await notificationService.submitVote(broadcastId, empId, voteChoice);
          }
        }
      } catch (err) {
        console.log('[NotificationService] interactive response error:', err);
      }
    });
  } catch (e) {
    console.log('[NotificationService] addNotificationResponseReceivedListener error:', e);
  }
}

// Track IDs already displayed in the system notification shade to prevent duplicates
const shownInTrayIds = new Set<string>();

export const notificationService = {
  /**
   * Initializes notification channel and requests system permissions for status bar notifications
   */
  initNotifications: async (employeeId?: string): Promise<string | null> => {
    const initKey = employeeId || '__anon__';
    if (lastInitializedEmployeeId === initKey) {
      // Allow re-registering if user logged out and logged back in
      lastInitializedEmployeeId = null;
    }
    lastInitializedEmployeeId = initKey;

    // Android remote push notifications were removed from Expo Go in SDK 53+;
    // skip evaluating expo-notifications inside Expo Go while preserving full support in EAS/APK builds.
    const Notifications = getNotificationsModule();
    if (!Notifications) {
      return null;
    }

    try {
      if (Platform.OS === 'android') {
        try {
          await Notifications.deleteNotificationChannelAsync('aams_notify_v2').catch(() => {});
          await Notifications.setNotificationChannelAsync('aams_notify_v3', {
            name: 'إشعارات التطبيق',
            importance: Notifications.AndroidImportance.MAX,
            sound: 'aams_notify.wav',
            vibrationPattern: [0, 280, 140, 280],
            lightColor: '#ea580c',
            enableVibrate: true,
            showBadge: true,
            lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
          });
        } catch (chanErr) {
          // Expo Go on Android does not support custom notification channels
        }
      }

      // Register interactive survey action buttons for lockscreen and notification shade
      try {
        await Notifications.setNotificationCategoryAsync('POLL_CATEGORY', [
          {
            identifier: 'VOTE_AGREE',
            buttonTitle: 'موافق',
            options: {
              opensAppToForeground: false,
            },
          },
          {
            identifier: 'VOTE_DISAGREE',
            buttonTitle: 'معترض',
            options: {
              opensAppToForeground: false,
            },
          },
        ]);
      } catch (catErr) {
        console.log('[NotificationService] setNotificationCategory notice:', catErr);
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        lastInitializedEmployeeId = null;
        console.log('[NotificationService] Permission not granted for notifications');
        return null;
      }

      // 1. On Android (Dev Client / Google Play / standalone build), fetch native FCM device token
      let fcmToken = '';
      if (Platform.OS === 'android') {
        try {
          const deviceData = await Notifications.getDevicePushTokenAsync();
          if (deviceData?.data) {
            fcmToken = typeof deviceData.data === 'string' ? deviceData.data : (deviceData.data as any).token || '';
            console.log('[NotificationService] Native FCM Token retrieved successfully');
          }
        } catch (devErr) {
          console.log('[NotificationService] Android native FCM device token notice:', devErr);
        }
      }

      // 2. Also obtain Expo Push Token using the active EAS projectId from app.json
      let expoToken = '';
      const easProjectId =
        Constants.expoConfig?.extra?.eas?.projectId ||
        (Constants as any)?.easConfig?.projectId ||
        '952844e9-c2bd-47ea-a842-cb120a74f4bc';
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: easProjectId,
        });
        if (tokenData?.data) {
          expoToken = tokenData.data;
          console.log('[NotificationService] Expo Push Token retrieved successfully');
        }
      } catch (tokenErr) {
        console.log('[NotificationService] Expo Push token notice:', tokenErr);
      }

      // Combine available tokens (comma-separated if both exist, preferring native FCM on Android)
      const validTokens = [fcmToken, expoToken].filter((t) => typeof t === 'string' && t.trim() !== '');
      const pushToken = validTokens.join(',');

      if (!pushToken) {
        lastInitializedEmployeeId = null;
      }

      // Register push token with backend
      if (employeeId && pushToken) {
        const lang = (await getStoredLanguage()) || 'ar';
        await apiRequest(`/employees/me/push-token?employee_id=${employeeId}`, {
          method: 'POST',
          body: JSON.stringify({
            push_token: pushToken,
            device_uuid: Device.modelName || 'mobile',
            language: lang,
          }),
          timeoutMs: 6000,
        }).catch((err) => {
          lastInitializedEmployeeId = null;
          console.log('[NotificationService] push-token save error:', err);
        });
      }

      return pushToken || null;
    } catch (e) {
      console.log('[NotificationService] initNotifications notice:', e);
      return null;
    }
  },

  /**
   * Fires a native system tray notification in the Android status bar / notification shade
   */
  showSystemTrayNotification: async (item: BroadcastNotificationItem): Promise<void> => {
    try {
      const Notifications = getNotificationsModule();
      if (!Notifications) return;
      if (shownInTrayIds.has(item.id)) return;
      shownInTrayIds.add(item.id);

      const content: NotificationsTypes.NotificationContentInput = {
        title: item.title,
        body: item.has_poll ? `${item.body}\n(استبيان: موافق / معترض)` : item.body,
        data: { broadcastId: item.id, image_url: item.image_url },
        sound: 'aams_notify.wav',
        priority: Notifications.AndroidNotificationPriority.MAX,
      };

      if (item.image_url) {
        let fullImgUrl = item.image_url.trim();
        if (!fullImgUrl.startsWith('http://') && !fullImgUrl.startsWith('https://')) {
          const clean = fullImgUrl.replace(/^\/+/, '');
          fullImgUrl = `https://api.kerd2sy.com/${clean}`;
        }
        (content as any).attachments = [{ url: fullImgUrl }];
      }

      await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          channelId: 'aams_notify_v3',
        },
      });
    } catch (e) {
      console.log('[NotificationService] showSystemTrayNotification notice:', e);
    }
  },

  getUnreadBroadcasts: async (employeeId: string): Promise<BroadcastNotificationItem[]> => {
    if (!employeeId) return [];
    try {
      const res = await apiRequest<{ data: BroadcastNotificationItem[]; unread_count: number }>(
        `/notifications/employee/unread?employee_id=${employeeId}`,
        { timeoutMs: 7000 }
      );
      return res?.data || [];
    } catch (e) {
      return [];
    }
  },

  getAllBroadcasts: async (employeeId: string): Promise<BroadcastNotificationItem[]> => {
    if (!employeeId) return [];
    try {
      const res = await apiRequest<{ data: BroadcastNotificationItem[] }>(
        `/notifications/employee/broadcasts?employee_id=${employeeId}`,
        { timeoutMs: 7000 }
      );
      return res?.data || [];
    } catch (e) {
      return [];
    }
  },

  markAsRead: async (broadcastId: string, employeeId: string): Promise<boolean> => {
    try {
      await apiRequest(`/notifications/employee/read/${broadcastId}?employee_id=${employeeId}`, {
        method: 'POST',
        timeoutMs: 6000,
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  markAllAsRead: async (employeeId: string): Promise<boolean> => {
    if (!employeeId) return false;
    try {
      await apiRequest(`/notifications/employee/read-all?employee_id=${employeeId}`, {
        method: 'POST',
        timeoutMs: 6000,
      });
      return true;
    } catch (e) {
      console.log('[NotificationService] markAllAsRead notice:', e);
      return false;
    }
  },

  submitVote: async (
    broadcastId: string,
    employeeId: string,
    response: 'AGREE' | 'DISAGREE',
    reason?: string
  ): Promise<boolean> => {
    try {
      await apiRequest(`/notifications/employee/vote/${broadcastId}?employee_id=${employeeId}`, {
        method: 'POST',
        body: JSON.stringify({ response, reason: reason || '' }),
        timeoutMs: 8000,
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  getPersonalNotifications: async (
    portal: NotificationPortalType = 'mandob'
  ): Promise<PersonalNotificationItem[]> => {
    try {
      const res = await apiRequest<{ data: PersonalNotificationItem[] }>(
        `/notifications?portal=${encodeURIComponent(portal)}`,
        { timeoutMs: 8000 }
      );
      const raw = Array.isArray(res?.data) ? res.data : [];
      return filterAndDeduplicatePersonalNotifications(raw, portal);
    } catch (e) {
      return [];
    }
  },

  markPersonalNotificationAsRead: async (id: string): Promise<boolean> => {
    if (!id) return false;
    try {
      await apiRequest(`/notifications/${id}/read`, {
        method: 'PUT',
        timeoutMs: 6000,
      });
      return true;
    } catch {
      return false;
    }
  },

  markAllPersonalNotificationsAsRead: async (): Promise<boolean> => {
    try {
      await apiRequest(`/notifications/read-all`, {
        method: 'PUT',
        timeoutMs: 6000,
      });
      return true;
    } catch {
      return false;
    }
  },

  clearAllPersonalNotifications: async (): Promise<boolean> => {
    try {
      await apiRequest(`/notifications/clear-all`, {
        method: 'DELETE',
        timeoutMs: 6000,
      });
      return true;
    } catch {
      return false;
    }
  },
};
