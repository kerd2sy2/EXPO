import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { ThemeColors } from '../../../types/delegate';

interface ShiftReadinessSheetProps {
  visible: boolean;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const ShiftReadinessSheet: React.FC<ShiftReadinessSheetProps> = ({
  visible,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const [locGranted, setLocGranted] = useState(false);
  const [notifGranted, setNotifGranted] = useState(false);
  const [batteryOpened, setBatteryOpened] = useState(false);

  const checkPerms = async () => {
    try {
      const [loc, notif] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Notifications.getPermissionsAsync(),
      ]);
      setLocGranted(loc.status === 'granted');
      setNotifGranted(notif.status === 'granted');
    } catch {}
  };

  useEffect(() => {
    if (!visible || Platform.OS === 'web') return;
    void checkPerms();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkPerms();
    });
    return () => sub.remove();
  }, [visible]);

  const handleOpenBatterySettings = async () => {
    setBatteryOpened(true);
    try {
      if (Platform.OS === 'android' && typeof Linking.sendIntent === 'function') {
        await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
        return;
      }
    } catch {
      // Fallback to app settings if device ROM blocks direct intent
    }
    await Linking.openSettings().catch(() => {});
  };

  const handleRequestLocation = async () => {
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      setLocGranted(res.status === 'granted');
      if (res.status !== 'granted' && !res.canAskAgain) {
        await Linking.openSettings();
      }
    } catch {}
  };

  const handleRequestNotif = async () => {
    try {
      const res = await Notifications.requestPermissionsAsync();
      setNotifGranted(res.status === 'granted');
      if (res.status !== 'granted' && !res.canAskAgain) {
        await Linking.openSettings();
      }
    } catch {}
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const sheetBg = isDarkMode ? '#141417' : '#ffffff';
  const btnBg = isDarkMode ? '#f5f5f5' : '#111827';
  const btnTxt = isDarkMode ? '#111827' : '#ffffff';

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={[s.sheet, { backgroundColor: sheetBg, borderColor: colors.border }]} onPress={(e) => e.stopPropagation()}>
          <View style={[s.handle, { backgroundColor: colors.border }]} />
          <Text style={[s.title, { color: colors.textPrimary, textAlign: alignTxt }]}>
            تأكّد من جاهزية تتبع الوردية
          </Text>
          <Text style={[s.subtitle, { color: colors.textSecondary, textAlign: alignTxt }]}>
            هذه الإعدادات تضمن تسجيل خط سيرك ومسافتك بدقة في الخلفية بدون توقف.
          </Text>

          {/* 1. Location Permission */}
          <View style={[s.itemRow, { flexDirection: rowDir, borderBottomColor: colors.border }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[s.itemTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                السماح بالوصول للموقع الجغرافي
              </Text>
              <Text style={[s.itemDesc, { color: colors.textSecondary, textAlign: alignTxt }]}>
                مطلوب لتسجيل خط السير والمسافة المقطوعة أثناء الوردية فقط.
              </Text>
            </View>
            {locGranted ? (
              <View style={s.donePill}>
                <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                <Text style={s.doneText}>مفعّل</Text>
              </View>
            ) : (
              <TouchableOpacity style={[s.actionBtn, { backgroundColor: btnBg }]} onPress={handleRequestLocation} activeOpacity={0.82}>
                <Text style={[s.actionBtnTxt, { color: btnTxt }]}>السماح</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 2. Notifications Permission */}
          <View style={[s.itemRow, { flexDirection: rowDir, borderBottomColor: colors.border }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[s.itemTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                تفعيل إشعارات الوردية
              </Text>
              <Text style={[s.itemDesc, { color: colors.textSecondary, textAlign: alignTxt }]}>
                يُبقي خدمة التتبع نشطة في الخلفية عند قفل الشاشة.
              </Text>
            </View>
            {notifGranted ? (
              <View style={s.donePill}>
                <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                <Text style={s.doneText}>مفعّل</Text>
              </View>
            ) : (
              <TouchableOpacity style={[s.actionBtn, { backgroundColor: btnBg }]} onPress={handleRequestNotif} activeOpacity={0.82}>
                <Text style={[s.actionBtnTxt, { color: btnTxt }]}>السماح</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 3. Battery Unrestricted ("اترك التطبيق يعمل") */}
          <View style={[s.itemRow, { flexDirection: rowDir, borderBottomWidth: 0 }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[s.itemTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                اترك التطبيق يعمل في الخلفية
              </Text>
              <Text style={[s.itemDesc, { color: colors.textSecondary, textAlign: alignTxt }]}>
                اسمح للتطبيق بالعمل بدون قيود البطارية حتى لا يتوقف خط السير.
              </Text>
            </View>
            {batteryOpened ? (
              <TouchableOpacity
                style={s.donePill}
                onPress={handleOpenBatterySettings}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                <Text style={s.doneText}>تم الفتح</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[s.actionBtn, { backgroundColor: btnBg }]}
                onPress={handleOpenBatterySettings}
                activeOpacity={0.82}
              >
                <Text style={[s.actionBtnTxt, { color: btnTxt }]}>السماح</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity style={s.dismissBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={[s.dismissTxt, { color: colors.textSecondary }]}>
              {locGranted && notifGranted ? 'متابعة' : 'ليس الآن'}
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28 },
  handle: { width: 42, height: 4, borderRadius: 999, alignSelf: 'center', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: '900', marginBottom: 6 },
  subtitle: { fontSize: 13, fontWeight: '500', lineHeight: 19, marginBottom: 14 },
  itemRow: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center', gap: 14 },
  itemTitle: { fontSize: 14, fontWeight: '800', marginBottom: 3 },
  itemDesc: { fontSize: 12, fontWeight: '500', lineHeight: 17 },
  actionBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, minWidth: 96, alignItems: 'center' },
  actionBtnTxt: { fontSize: 12.5, fontWeight: '800' },
  donePill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(22,163,74,0.12)' },
  doneText: { color: '#16a34a', fontSize: 12, fontWeight: '800' },
  dismissBtn: { marginTop: 12, paddingVertical: 10, alignItems: 'center' },
  dismissTxt: { fontSize: 14, fontWeight: '700' },
});
