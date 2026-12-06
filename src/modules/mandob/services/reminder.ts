import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language, WorkSession } from '../../../types/delegate';
import { getNotificationsModule } from '../../../services/notifications/notifications';
import { analyzeDriverShiftHabit } from './timeAnalyzer';

const SHIFT_REMINDER_CHANNEL_ID = 'aams_shift_alarm_v2';
const SHIFT_REMINDER_SOUND = 'shift_alarm.wav';
const SHIFT_REMINDER_ID_PREFIX = 'aams_shift_rem_';
const SHIFT_11H_END_REMINDER_ID = 'aams_shift_11h_end_rem';
const ELEVEN_HOURS_MS = 11 * 60 * 60 * 1000;
const SHIFT_REMINDER_SIG_KEY = '@aams_smart_shift_reminder_sig_v4';

const SHIFT_11H_END_COPY: Record<Language, { title: string; body: string }> = {
  ar: {
    title: 'تذكير بقفل الشفت ⏰',
    body: 'لا تنسى قفل الشفت وتسجيل طلباتك وبنزينك',
  },
  en: {
    title: 'Shift End Reminder ⏰',
    body: 'Don’t forget to close your shift and log your orders and fuel',
  },
  ur: {
    title: 'شفٹ بند کرنے کی یاد دہانی ⏰',
    body: 'اپنی شفٹ بند کرنا اور آرڈرز و پیٹرول درج کرنا نہ بھولیں',
  },
  bn: {
    title: 'শিফট শেষ করার রিমাইন্ডার ⏰',
    body: 'আপনার শিফট বন্ধ করতে এবং অর্ডার ও ফুয়েল লিখতে ভুলবেন না',
  },
};
const WAKEUP_VIBRATION_PATTERN = [0, 700, 250, 700, 250, 700, 250, 900];
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAYS_AHEAD = 3;

type ReminderStep = 'step1' | 'step2' | 'step3';

// 3 escalating reminders spaced 10 minutes apart around the driver's learned usual start time T:
// Step 1: T - 5 min | Step 2: T + 5 min (+10m) | Step 3: T + 15 min (+10m)
const SMART_REMINDER_OFFSETS: { offsetMinutes: number; step: ReminderStep }[] = [
  { offsetMinutes: -5, step: 'step1' },
  { offsetMinutes: 5, step: 'step2' },
  { offsetMinutes: 15, step: 'step3' },
];

const SMART_REMINDER_COPY: Record<
  Language,
  Record<ReminderStep, { title: string; body: string }>
> = {
  ar: {
    step1: {
      title: 'وقت عملك المعتاد اقترب ⏰',
      body: 'استعد لبدء شفت اليوم وافتح التطبيق عند جاهزيتك',
    },
    step2: {
      title: 'افتح التطبيق وابدأ العمل الآن',
      body: 'لا تنسَ مراجعة العداد والتأكد أن عداد الدراجة يطابق التطبيق',
    },
    step3: {
      title: 'تذكير أخير لبدء العمل 🔔',
      body: 'لم تبدأ شفت اليوم بعد، افتح التطبيق واضغط بدء العمل الآن',
    },
  },
  en: {
    step1: {
      title: 'Your Usual Shift Time Is Near ⏰',
      body: 'Get ready to start today’s shift and open the app when ready',
    },
    step2: {
      title: 'Open the App & Start Work Now',
      body: 'Don’t forget to check the odometer and make sure it matches the app',
    },
    step3: {
      title: 'Final Shift Reminder 🔔',
      body: 'You haven’t started today’s shift yet — open the app to start now',
    },
  },
  ur: {
    step1: {
      title: 'آپ کے کام کا معمول کا وقت قریب ہے ⏰',
      body: 'آج کی شفٹ شروع کرنے کے لیے تیار ہو جائیں',
    },
    step2: {
      title: 'ایپ کھولیں اور ابھی کام شروع کریں',
      body: 'میٹر چیک کرنا نہ بھولیں اور یقینی بنائیں کہ بائیک کا میٹر ایپ سے میل کھاتا ہے',
    },
    step3: {
      title: 'کام شروع کرنے کی آخری یاد دہانی 🔔',
      body: 'آپ نے ابھی تک آج کی شفٹ شروع نہیں کی، ابھی ایپ کھول کر شروع کریں',
    },
  },
  bn: {
    step1: {
      title: 'আপনার প্রতিদিনের কাজের সময় কাছে ⏰',
      body: 'আজকের শিফট শুরু করার জন্য প্রস্তুত হন',
    },
    step2: {
      title: 'অ্যাপ খুলুন এবং এখনই কাজ শুরু করুন',
      body: 'ওডোমিটার চেক করতে ভুলবেন না এবং নিশ্চিত করুন যে বাইকের মিটার অ্যাপের সাথে মিলছে',
    },
    step3: {
      title: 'কাজ শুরুর শেষ রিমাইন্ডার 🔔',
      body: 'আপনি এখনও আজকের শিফট শুরু করেননি — এখনই অ্যাপ খুলে শুরু করুন',
    },
  },
};

function getRiyadhDateParts(dateMs: number) {
  const rd = new Date(dateMs + RIYADH_OFFSET_MS);
  const year = rd.getUTCFullYear();
  const month = rd.getUTCMonth();
  const day = rd.getUTCDate();
  const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, key };
}

function hasStartedShiftTodayInRiyadh(
  activeSession: WorkSession | null,
  historySessions: WorkSession[],
  todayRiyadhKey: string
): boolean {
  if (activeSession) return true;
  if (!Array.isArray(historySessions) || historySessions.length === 0) return false;

  return historySessions.some((s) => {
    if (!s || s.status === 'CANCELLED' || !s.start_time) return false;
    const ts = new Date(s.start_time).getTime();
    if (isNaN(ts)) return false;
    return getRiyadhDateParts(ts).key === todayRiyadhKey;
  });
}

async function ensureShiftReminderChannel(): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications || Platform.OS !== 'android') return;

  try {
    await Notifications.deleteNotificationChannelAsync('aams_shift_alarm_v1').catch(() => {});
    await Notifications.setNotificationChannelAsync(SHIFT_REMINDER_CHANNEL_ID, {
      name: 'منبه بدء العمل اليومي',
      importance: Notifications.AndroidImportance.MAX,
      sound: SHIFT_REMINDER_SOUND,
      vibrationPattern: WAKEUP_VIBRATION_PATTERN,
      lightColor: '#fa5103',
      enableVibrate: true,
      showBadge: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.ALARM,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
    });
  } catch {
    // Safe fallback in Expo Go
  }
}

export async function cancelShiftStartReminders(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SHIFT_REMINDER_SIG_KEY);
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    const toCancel = scheduled.filter((n) =>
      String(n.identifier || '').startsWith(SHIFT_REMINDER_ID_PREFIX)
    );
    await Promise.all(
      toCancel.map((n) =>
        Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})
      )
    );
  } catch {
    // Non-blocking cleanup
  }
}

export async function syncShift11HourEndReminder(
  activeSession: WorkSession | null,
  lang: Language
): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  try {
    await Notifications.cancelScheduledNotificationAsync(SHIFT_11H_END_REMINDER_ID).catch(() => {});

    if (!activeSession || !activeSession.start_time) return;
    const startMs = new Date(activeSession.start_time).getTime();
    if (isNaN(startMs)) return;

    const fireMs = startMs + ELEVEN_HOURS_MS;
    if (fireMs <= Date.now() + 5000) return;

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await ensureShiftReminderChannel();
    const copy = SHIFT_11H_END_COPY[lang] || SHIFT_11H_END_COPY.ar;
    const dateTriggerType = Notifications.SchedulableTriggerInputTypes?.DATE;

    await Notifications.scheduleNotificationAsync({
      identifier: SHIFT_11H_END_REMINDER_ID,
      content: {
        title: copy.title,
        body: copy.body,
        sound: SHIFT_REMINDER_SOUND,
        vibrate: WAKEUP_VIBRATION_PATTERN,
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { type: 'SHIFT_11H_END_REMINDER', sessionId: activeSession.id },
      },
      trigger: dateTriggerType
        ? { type: dateTriggerType, date: new Date(fireMs), channelId: SHIFT_REMINDER_CHANNEL_ID }
        : ({ date: new Date(fireMs), channelId: SHIFT_REMINDER_CHANNEL_ID } as any),
    });
  } catch (err) {
    console.log('[ShiftReminderService] 11h end reminder notice:', err);
  }
}

export async function syncShiftStartReminders(params: {
  employeeId?: string | null;
  activeSession: WorkSession | null;
  historySessions: WorkSession[];
  lang: Language;
}): Promise<void> {
  const { employeeId, activeSession, historySessions, lang } = params;
  await syncShift11HourEndReminder(employeeId ? activeSession : null, lang);
  if (!employeeId) {
    await cancelShiftStartReminders();
    return;
  }

  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  try {
    await ensureShiftReminderChannel();

    const nowMs = Date.now();
    const habit = analyzeDriverShiftHabit(historySessions, activeSession, nowMs);

    // Wait until driver completes at least 5 consistent days before activating smart reminders
    if (!habit.hasSmartHabit || habit.medianMinute === null) {
      await cancelShiftStartReminders();
      return;
    }

    const today = getRiyadhDateParts(nowMs);
    const workedToday = hasStartedShiftTodayInRiyadh(activeSession, historySessions, today.key);
    const signature = `${employeeId}:${today.key}:${workedToday ? '1' : '0'}:m${habit.medianMinute}:${lang}`;

    const existingSig = await AsyncStorage.getItem(SHIFT_REMINDER_SIG_KEY);
    if (existingSig === signature) {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
      if (scheduled.some((n) => String(n.identifier || '').startsWith(SHIFT_REMINDER_ID_PREFIX))) {
        return;
      }
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus !== 'granted') return;

    await ensureShiftReminderChannel();

    // Clear previous reminders before scheduling updated ones
    const existingScheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    const oldIds = existingScheduled
      .filter((n) => String(n.identifier || '').startsWith(SHIFT_REMINDER_ID_PREFIX))
      .map((n) => n.identifier);
    await Promise.all(
      oldIds.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {}))
    );

    const copy = SMART_REMINDER_COPY[lang] || SMART_REMINDER_COPY.ar;
    const dateTriggerType = Notifications.SchedulableTriggerInputTypes?.DATE;

    // If driver already started work today, cancel today's remaining steps and schedule starting tomorrow
    const startDayOffset = workedToday ? 1 : 0;

    for (let dayOffset = startDayOffset; dayOffset <= DAYS_AHEAD; dayOffset++) {
      for (const item of SMART_REMINDER_OFFSETS) {
        const targetMinuteOfDay = habit.medianMinute + item.offsetMinutes;
        const fireMs = Date.UTC(
          today.year,
          today.month,
          today.day + dayOffset,
          -3, // Riyadh UTC+3 base midnight in UTC
          targetMinuteOfDay,
          0,
          0
        );
        if (fireMs <= nowMs + 5000) continue;

        const msg = copy[item.step];
        const identifier = `${SHIFT_REMINDER_ID_PREFIX}d${dayOffset}_${item.step}`;

        await Notifications.scheduleNotificationAsync({
          identifier,
          content: {
            title: msg.title,
            body: msg.body,
            sound: SHIFT_REMINDER_SOUND,
            vibrate: WAKEUP_VIBRATION_PATTERN,
            priority: Notifications.AndroidNotificationPriority.MAX,
            data: { type: 'SHIFT_START_REMINDER', step: item.step },
          },
          trigger: dateTriggerType
            ? {
                type: dateTriggerType,
                date: new Date(fireMs),
                channelId: SHIFT_REMINDER_CHANNEL_ID,
              }
            : ({
                date: new Date(fireMs),
                channelId: SHIFT_REMINDER_CHANNEL_ID,
              } as any),
        });
      }
    }

    await AsyncStorage.setItem(SHIFT_REMINDER_SIG_KEY, signature);
  } catch (err) {
    console.log('[ShiftReminderService] schedule notice:', err);
  }
}
