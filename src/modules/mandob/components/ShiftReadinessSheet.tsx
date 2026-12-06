import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Platform,
  Pressable,
  AppState,
  Animated,
  DeviceEventEmitter,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { ThemeColors } from '../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../constants/delegateTheme';

const BATTERY_DONE_KEY = '@aams_battery_guide_done_v1';

interface ShiftReadinessSheetProps {
  visible: boolean;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

interface StepItem {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  done: boolean;
  doneLabel: string;
  actionLabel: string;
  pastelBg: string;
  onPress: () => void;
}

export const ShiftReadinessSheet: React.FC<ShiftReadinessSheetProps> = ({
  visible,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const insets = useSafeAreaInsets();
  const [locGranted, setLocGranted] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [notifGranted, setNotifGranted] = useState(false);
  const [batteryOpened, setBatteryOpened] = useState(false);

  const slideAnim = useRef(new Animated.Value(40)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const checkPerms = async () => {
    try {
      const [loc, gps, notif, bat] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.hasServicesEnabledAsync().catch(() => true),
        Notifications.getPermissionsAsync(),
        AsyncStorage.getItem(BATTERY_DONE_KEY).catch(() => null),
      ]);
      const locOk = loc.status === 'granted';
      const notifOk = notif.status === 'granted';
      const batOk = bat === '1';
      setLocGranted(locOk);
      setGpsEnabled(gps);
      setNotifGranted(notifOk);
      if (batOk) setBatteryOpened(true);
      if (locOk && gps && notifOk && batOk) {
        onClose();
      }
    } catch {}
  };

  useEffect(() => {
    if (!visible) return;
    slideAnim.setValue(40);
    fadeAnim.setValue(0);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, bounciness: 5, speed: 16, useNativeDriver: true }),
    ]).start();

    if (Platform.OS === 'web') return;
    void checkPerms();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkPerms();
    });
    return () => sub.remove();
  }, [visible, fadeAnim, slideAnim]);

  const handleOpenBatterySettings = async () => {
    setBatteryOpened(true);
    await AsyncStorage.setItem(BATTERY_DONE_KEY, '1').catch(() => {});
    await Linking.openSettings().catch(() => {});
  };

  const handleRequestLocation = async () => {
    try {
      if (locGranted && !gpsEnabled) {
        if (Platform.OS === 'android' && typeof Linking.sendIntent === 'function') {
          await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() => Linking.openSettings());
        } else {
          await Linking.openSettings();
        }
        return;
      }
      const res = await Location.requestForegroundPermissionsAsync();
      const granted = res.status === 'granted';
      setLocGranted(granted);
      if (granted) {
        DeviceEventEmitter.emit('AAMS_LOCATION_PERMISSION_GRANTED');
      } else if (!res.canAskAgain) {
        await Linking.openSettings();
      }
    } catch {}
  };

  const handleRequestNotif = async () => {
    try {
      const res = await Notifications.requestPermissionsAsync();
      const granted = res.status === 'granted';
      setNotifGranted(granted);
      if (granted) {
        DeviceEventEmitter.emit('AAMS_NOTIF_PERMISSION_GRANTED');
      } else if (!res.canAskAgain) {
        // Jump straight to AAMS's own Notification toggle screen (1 switch, not generic App Info)
        if (Platform.OS === 'android' && typeof Linking.sendIntent === 'function') {
          await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
            { key: 'android.provider.extra.APP_PACKAGE', value: 'com.aams.manadeeb' },
          ]).catch(() => Linking.openSettings());
        } else {
          await Linking.openSettings();
        }
      }
    } catch {}
  };

  const locationFullyOk = locGranted && gpsEnabled;
  const allCoreReady = locationFullyOk && notifGranted;
  const allReady = allCoreReady && batteryOpened;
  const completedCount = Number(locationFullyOk) + Number(notifGranted) + Number(batteryOpened);

  const handlePrimaryAction = async () => {
    if (!locationFullyOk) return handleRequestLocation();
    if (!notifGranted) return handleRequestNotif();
    if (!batteryOpened) return handleOpenBatterySettings();
    onClose();
  };

  const handleSafeDismiss = () => {
    // Keep modal persistent while any critical permission (Location / GPS / Notifications) is disabled
    if (allCoreReady) onClose();
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const iconColor = isDarkMode ? '#F5F5F5' : '#212121';
  const sheetBg = isDarkMode ? '#141418' : '#FFFFFF';
  const cardBg = isDarkMode ? '#1C1C22' : '#F8FAFC';
  const cardDoneBg = isDarkMode ? 'rgba(22, 163, 74, 0.12)' : '#F0FDF4';
  const cardDoneBorder = isDarkMode ? 'rgba(34, 197, 94, 0.35)' : '#BBF7D0';
  const cardBorder = isDarkMode ? 'rgba(255,255,255,0.08)' : '#E2E8F0';
  const pillBtnBg = isDarkMode ? '#F5F5F5' : '#212121';
  const pillBtnTxt = isDarkMode ? '#141418' : '#FFFFFF';

  const steps: StepItem[] = [
    {
      key: 'loc',
      icon: 'location-outline',
      title: locGranted && !gpsEnabled ? 'تشغيل الـ GPS (الموقع)' : 'الموقع الجغرافي',
      desc: locGranted && !gpsEnabled
        ? 'خدمات الموقع مغلقة على الهاتف — يرجى تشغيلها للمتابعة'
        : 'مطلوب لتسجيل خط السير والمسافة أثناء الوردية',
      done: locationFullyOk,
      doneLabel: 'مفعّل',
      actionLabel: locGranted && !gpsEnabled ? 'تشغيل' : 'السماح',
      pastelBg: isDarkMode ? 'rgba(56,189,248,0.16)' : '#E0F2FE',
      onPress: handleRequestLocation,
    },
    {
      key: 'notif',
      icon: 'notifications-outline',
      title: 'إشعارات التطبيق والوردية',
      desc: 'ضروري لاستلام التنبيهات وإبقاء التتبع نشطاً في الخلفية',
      done: notifGranted,
      doneLabel: 'مفعّل',
      actionLabel: 'تفعيل',
      pastelBg: isDarkMode ? 'rgba(167,139,250,0.16)' : '#EDE9FE',
      onPress: handleRequestNotif,
    },
    {
      key: 'battery',
      icon: 'battery-charging-outline',
      title: 'إدارة استخدام البطارية',
      desc: 'اختر: البطارية ← غير مقيد',
      done: batteryOpened,
      doneLabel: 'تم الفتح',
      actionLabel: 'غير مقيد',
      pastelBg: isDarkMode ? 'rgba(251,191,36,0.16)' : '#FEF3C7',
      onPress: handleOpenBatterySettings,
    },
  ];

  const primaryLabel = !locGranted
    ? 'تفعيل الموقع الجغرافي'
    : !gpsEnabled
      ? 'تشغيل الـ GPS من الإعدادات'
      : !notifGranted
        ? 'تفعيل إشعارات التطبيق'
        : !batteryOpened
          ? 'فتح إعدادات البطارية (غير مقيد)'
          : 'جاهز للانطلاق';

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={handleSafeDismiss}>
      <Pressable style={s.backdrop} onPress={handleSafeDismiss}>
        <Animated.View
          style={[
            s.sheet,
            {
              backgroundColor: sheetBg,
              borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
              paddingBottom: Math.max(insets.bottom, 18) + 8,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[s.handle, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.18)' : '#CBD5E1' }]} />

            <View style={s.heroWrap}>
              <View
                style={[
                  s.heroIconBox,
                  {
                    backgroundColor: allReady
                      ? isDarkMode ? 'rgba(34,197,94,0.18)' : '#DCFCE7'
                      : isDarkMode ? 'rgba(255,141,76,0.16)' : '#FFF1E6',
                  },
                ]}
              >
                <Ionicons
                  name={allReady ? 'shield-checkmark-outline' : 'navigate-circle-outline'}
                  size={28}
                  color={allReady ? '#16A34A' : iconColor}
                />
              </View>

              <Text style={[s.title, { color: colors.textPrimary }]}>صلاحيات تشغيل التطبيق</Text>
              <Text style={[s.subtitle, { color: colors.textSecondary }]}>
                {allCoreReady
                  ? 'كل الصلاحيات الأساسية مفعّلة — يُنصح بضبط البطارية على غير مقيد'
                  : 'يجب تفعيل الصلاحيات التالية لعمل التطبيق وتتبع الوردية بشكل سليم'}
              </Text>

              <View style={[s.progressRow, { flexDirection: rowDir }]}>
                <View style={[s.progressTrack, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.09)' : '#E2E8F0' }]}>
                  <View
                    style={[
                      s.progressFill,
                      {
                        width: `${Math.round((completedCount / 3) * 100)}%`,
                        backgroundColor: allReady ? '#16A34A' : '#E15200',
                      },
                    ]}
                  />
                </View>
                <Text style={[s.progressText, { color: allReady ? '#16A34A' : colors.textSecondary }]}>
                  {completedCount} / 3
                </Text>
              </View>
            </View>

            <View style={s.cardsWrap}>
              {steps.map((step) => (
                <TouchableOpacity
                  key={step.key}
                  activeOpacity={0.82}
                  onPress={step.done && step.key !== 'battery' ? undefined : step.onPress}
                  style={[
                    s.stepCard,
                    {
                      flexDirection: rowDir,
                      backgroundColor: step.done ? cardDoneBg : cardBg,
                      borderColor: step.done ? cardDoneBorder : cardBorder,
                    },
                  ]}
                >
                  <View
                    style={[
                      s.iconBox,
                      {
                        backgroundColor: step.done
                          ? isDarkMode ? 'rgba(34,197,94,0.2)' : '#DCFCE7'
                          : step.pastelBg,
                      },
                    ]}
                  >
                    <Ionicons name={step.icon} size={20} color={step.done ? '#16A34A' : iconColor} />
                  </View>

                  <View style={[s.stepBody, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[s.stepTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                      {step.title}
                    </Text>
                    <Text style={[s.stepDesc, { color: colors.textSecondary, textAlign: alignTxt }]}>
                      {step.desc}
                    </Text>
                  </View>

                  {step.done ? (
                    <View style={s.doneBadge}>
                      <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                      <Text style={s.doneText}>{step.doneLabel}</Text>
                    </View>
                  ) : (
                    <View style={[s.miniBtn, { backgroundColor: pillBtnBg }]}>
                      <Text style={[s.miniBtnTxt, { color: pillBtnTxt }]}>{step.actionLabel}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity activeOpacity={0.86} onPress={handlePrimaryAction} style={[s.primaryBtn, AAMS_BUTTON_GRADIENT]}>
              <Ionicons name={allReady ? 'checkmark-done-outline' : 'flash-outline'} size={18} color="#FFFFFF" />
              <Text style={s.primaryBtnTxt}>{primaryLabel}</Text>
            </TouchableOpacity>

            {allCoreReady && !allReady && (
              <TouchableOpacity style={s.skipBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={[s.skipTxt, { color: colors.textSecondary }]}>متابعة للرئيسية</Text>
              </TouchableOpacity>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.56)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, paddingHorizontal: 18, paddingTop: 10 },
  handle: { width: 40, height: 4, borderRadius: 999, alignSelf: 'center', marginBottom: 16 },
  heroWrap: { alignItems: 'center', marginBottom: 16 },
  heroIconBox: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontSize: 18, fontWeight: '900', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 12.5, fontWeight: '500', lineHeight: 18, textAlign: 'center', paddingHorizontal: 12, marginBottom: 12 },
  progressRow: { width: '100%', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
  progressTrack: { flex: 1, height: 6, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  progressText: { fontSize: 11.5, fontWeight: '800' },
  cardsWrap: { gap: 10, marginBottom: 16 },
  stepCard: { paddingHorizontal: 12, paddingVertical: 12, borderRadius: 16, borderWidth: 1, alignItems: 'center', gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepBody: { flex: 1 },
  stepTitle: { fontSize: 13.5, fontWeight: '800', marginBottom: 2 },
  stepDesc: { fontSize: 11.5, fontWeight: '500', lineHeight: 16 },
  miniBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, minWidth: 74, alignItems: 'center' },
  miniBtnTxt: { fontSize: 12, fontWeight: '800' },
  doneBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(22,163,74,0.14)' },
  doneText: { color: '#16A34A', fontSize: 11.5, fontWeight: '800' },
  primaryBtn: { height: 50, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' },
  primaryBtnTxt: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '900' },
  skipBtn: { marginTop: 8, paddingVertical: 8, alignItems: 'center' },
  skipTxt: { fontSize: 13, fontWeight: '700' },
});
