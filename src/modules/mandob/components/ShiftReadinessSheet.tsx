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

const BATTERY_DONE_KEY = '@aams_battery_guide_done_v1';

interface ShiftReadinessSheetProps {
  visible: boolean;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

interface PermRow {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  done: boolean;
  doneLabel: string;
  actionLabel: string;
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

  const slideAnim = useRef(new Animated.Value(32)).current;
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
    slideAnim.setValue(32);
    fadeAnim.setValue(0);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, bounciness: 3, speed: 18, useNativeDriver: true }),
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

  const handleSafeDismiss = () => {
    if (allCoreReady) onClose();
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const iconColor = isDarkMode ? '#F5F5F5' : '#212121';
  const sheetBg = isDarkMode ? '#141417' : '#FFFFFF';
  const groupBg = isDarkMode ? '#1B1B20' : '#F8F9FB';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)';
  const iconTileBg = isDarkMode ? 'rgba(255,255,255,0.07)' : '#FFFFFF';
  const btnBg = isDarkMode ? '#F5F5F5' : '#18181B';
  const btnTxt = isDarkMode ? '#141417' : '#FFFFFF';

  const rows: PermRow[] = [
    {
      key: 'loc',
      icon: 'location-outline',
      title: locGranted && !gpsEnabled ? 'تشغيل الـ GPS' : 'الموقع الجغرافي',
      desc: locGranted && !gpsEnabled
        ? 'يرجى تشغيل خدمات الموقع على الهاتف'
        : 'لتسجيل خط السير والمسافة أثناء الوردية',
      done: locationFullyOk,
      doneLabel: 'مفعّل',
      actionLabel: locGranted && !gpsEnabled ? 'تشغيل' : 'تفعيل',
      onPress: handleRequestLocation,
    },
    {
      key: 'notif',
      icon: 'notifications-outline',
      title: 'الإشعارات',
      desc: 'لتنبيهات الوردية واستمرار التتبع بالخلفية',
      done: notifGranted,
      doneLabel: 'مفعّل',
      actionLabel: 'تفعيل',
      onPress: handleRequestNotif,
    },
    {
      key: 'battery',
      icon: 'battery-charging-outline',
      title: 'استخدام البطارية',
      desc: 'من الإعدادات اختر: البطارية ← غير مقيد',
      done: batteryOpened,
      doneLabel: 'تم الفتح',
      actionLabel: 'الإعدادات',
      onPress: handleOpenBatterySettings,
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={handleSafeDismiss}>
      <Pressable style={s.backdrop} onPress={handleSafeDismiss}>
        <Animated.View
          style={[
            s.sheet,
            {
              backgroundColor: sheetBg,
              paddingBottom: Math.max(insets.bottom, 16) + 10,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[s.handle, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.16)' : '#D4D4D8' }]} />

            <View style={[s.header, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[s.title, { color: colors.textPrimary, textAlign: alignTxt }]}>
                أذونات تشغيل التطبيق
              </Text>
              <Text style={[s.subtitle, { color: colors.textSecondary, textAlign: alignTxt }]}>
                فعّل الأذونات التالية لضمان عمل التتبع والإشعارات بدون انقطاع
              </Text>
            </View>

            <View style={[s.groupCard, { backgroundColor: groupBg, borderColor: dividerColor }]}>
              {rows.map((row, idx) => (
                <TouchableOpacity
                  key={row.key}
                  activeOpacity={0.75}
                  onPress={row.done && row.key !== 'battery' ? undefined : row.onPress}
                  style={[
                    s.row,
                    {
                      flexDirection: rowDir,
                      borderBottomWidth: idx < rows.length - 1 ? StyleSheet.hairlineWidth : 0,
                      borderBottomColor: dividerColor,
                    },
                  ]}
                >
                  <View
                    style={[
                      s.iconTile,
                      {
                        backgroundColor: row.done
                          ? isDarkMode ? 'rgba(22,163,74,0.16)' : 'rgba(22,163,74,0.1)'
                          : iconTileBg,
                        borderColor: row.done ? 'transparent' : dividerColor,
                      },
                    ]}
                  >
                    <Ionicons
                      name={row.icon}
                      size={19}
                      color={row.done ? '#16A34A' : iconColor}
                    />
                  </View>

                  <View style={[s.rowText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[s.rowTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                      {row.title}
                    </Text>
                    <Text style={[s.rowDesc, { color: colors.textSecondary, textAlign: alignTxt }]}>
                      {row.desc}
                    </Text>
                  </View>

                  {row.done ? (
                    <View style={s.donePill}>
                      <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                      <Text style={s.doneTxt}>{row.doneLabel}</Text>
                    </View>
                  ) : (
                    <View style={[s.actionPill, { backgroundColor: btnBg }]}>
                      <Text style={[s.actionTxt, { color: btnTxt }]}>{row.actionLabel}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {allCoreReady && (
              <TouchableOpacity style={s.continueBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={[s.continueTxt, { color: colors.textSecondary }]}>متابعة</Text>
              </TouchableOpacity>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    alignSelf: 'center',
    marginBottom: 18,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 18,
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 12,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  rowDesc: {
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 16,
  },
  actionPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    minWidth: 70,
    alignItems: 'center',
  },
  actionTxt: {
    fontSize: 12,
    fontWeight: '700',
  },
  donePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(22,163,74,0.12)',
  },
  doneTxt: {
    color: '#16A34A',
    fontSize: 11.5,
    fontWeight: '700',
  },
  continueBtn: {
    marginTop: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  continueTxt: {
    fontSize: 14,
    fontWeight: '700',
  },
});
