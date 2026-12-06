import { Platform, Vibration } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language } from '../../../types/delegate';
import { getNotificationsModule } from '../../../services/notifications/notifications';

const OIL_CHANNEL_ID = 'aams_oil_urgent';
const OIL_REMINDER_ID = 'aams_oil_change_hourly_reminder';
const OIL_REMINDER_STATE_KEY = '@aams_oil_reminder_state_v1';
const OIL_LAST_VIBE_KEY = '@aams_oil_last_vibe_at_v1';
const ONE_HOUR_SECONDS = 3600;
const ONE_HOUR_MS = ONE_HOUR_SECONDS * 1000;

/** Strong 3-pulse vibration pattern for urgent oil-change alerts */
export const STRONG_OIL_VIBRATION_PATTERN = [0, 650, 200, 650, 200, 850];

const OIL_REMINDER_TEXT: Record<
  Language,
  { title: string; body: (bike: string) => string }
> = {
  ar: {
    title: 'تنبيه عاجل: موعد تغيير الزيت ⚠️',
    body: (bike) =>
      `الدباب (${bike}) يحتاج تغيير زيت الآن — يرجى التوجه للمشرف فوراً`,
  },
  en: {
    title: 'Urgent: Oil Change Due ⚠️',
    body: (bike) =>
      `Bike (${bike}) needs an oil change now — please report to your supervisor immediately`,
  },
  ur: {
    title: 'فوری تنبیہ: آئل تبدیل کرنے کا وقت ⚠️',
    body: (bike) =>
      `موٹر سائیکل (${bike}) کو ابھی تیل تبدیل کرنے کی ضرورت ہے — فوراً سپروائزر کے پاس جائیں`,
  },
  bn: {
    title: 'জরুরি সতর্কতা: তেল পরিবর্তনের সময় ⚠️',
    body: (bike) =>
      `বাইক (${bike}) এর এখনই তেল পরিবর্তন প্রয়োজন — অবিলম্বে সুপারভাইজারের কাছে যান`,
  },
};

async function ensureOilUrgentChannel(): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications || Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync(OIL_CHANNEL_ID, {
      name: 'تنبيهات غيار الزيت العاجلة',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: STRONG_OIL_VIBRATION_PATTERN,
      lightColor: '#ef4444',
      enableVibrate: true,
      showBadge: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch {
    // Safe fallback if running in Expo Go
  }
}

async function triggerStrongOilVibrationIfDue(bikeKey: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(OIL_LAST_VIBE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { bikeKey?: string; at?: number };
      if (
        parsed?.bikeKey === bikeKey &&
        typeof parsed.at === 'number' &&
        Date.now() - parsed.at < ONE_HOUR_MS
      ) {
        return;
      }
    }

    if (Platform.OS === 'android') {
      Vibration.vibrate(STRONG_OIL_VIBRATION_PATTERN);
    } else {
      Vibration.vibrate([0, 600, 200, 600]);
    }

    await AsyncStorage.setItem(
      OIL_LAST_VIBE_KEY,
      JSON.stringify({ bikeKey, at: Date.now() })
    );
  } catch {
    // Non-blocking vibration
  }
}

export async function cancelOilChangeReminder(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([OIL_REMINDER_STATE_KEY, OIL_LAST_VIBE_KEY]);
    const Notifications = getNotificationsModule();
    if (!Notifications) return;
    await Notifications.cancelScheduledNotificationAsync(OIL_REMINDER_ID).catch(() => {});
  } catch {
    // Non-blocking cleanup
  }
}

export async function syncOilChangeReminder(params: {
  needsOil: boolean;
  bike: string;
  lang: Language;
}): Promise<void> {
  const { needsOil, bike, lang } = params;
  const cleanBike = bike.trim();

  if (!needsOil || !cleanBike) {
    await cancelOilChangeReminder();
    return;
  }

  const stateSignature = `${cleanBike.toUpperCase()}:${lang}`;

  // 1. Trigger strong phone vibration immediately (throttled to once per hour)
  await triggerStrongOilVibrationIfDue(cleanBike.toUpperCase());

  // 2. Schedule hourly recurring local notification with strong vibration channel
  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  try {
    const existingSig = await AsyncStorage.getItem(OIL_REMINDER_STATE_KEY);
    if (existingSig === stateSignature) {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
      if (scheduled.some((item) => item.identifier === OIL_REMINDER_ID)) {
        return;
      }
    }

    await ensureOilUrgentChannel();

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    await Notifications.cancelScheduledNotificationAsync(OIL_REMINDER_ID).catch(() => {});

    const copy = OIL_REMINDER_TEXT[lang] || OIL_REMINDER_TEXT.ar;
    const triggerType = Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL;

    await Notifications.scheduleNotificationAsync({
      identifier: OIL_REMINDER_ID,
      content: {
        title: copy.title,
        body: copy.body(cleanBike),
        sound: true,
        priority: Notifications.AndroidNotificationPriority.MAX,
        vibrate: STRONG_OIL_VIBRATION_PATTERN,
        data: { type: 'oil_change_urgent', bike: cleanBike },
      },
      trigger: triggerType
        ? {
            type: triggerType,
            seconds: ONE_HOUR_SECONDS,
            repeats: true,
            channelId: OIL_CHANNEL_ID,
          }
        : ({
            seconds: ONE_HOUR_SECONDS,
            repeats: true,
            channelId: OIL_CHANNEL_ID,
          } as any),
    });

    await AsyncStorage.setItem(OIL_REMINDER_STATE_KEY, stateSignature);
  } catch (err) {
    console.log('[OilReminderService] schedule notice:', err);
  }
}
