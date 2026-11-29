import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Switch,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../types/delegate';
import { apiRequest } from '../../../services/api';

const CACHE_KEY = '@aams_supervisor_notif_prefs';

export interface SupervisorNotifPrefs {
  mute_shift_start: boolean;
  mute_shift_end: boolean;
}

interface NotificationSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  visible,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const [prefs, setPrefs] = useState<SupervisorNotifPrefs>({
    mute_shift_start: false,
    mute_shift_end: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (active && raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            setPrefs({
              mute_shift_start: Boolean(parsed.mute_shift_start),
              mute_shift_end: Boolean(parsed.mute_shift_end),
            });
          }
        }
      })
      .catch(() => {});

    setLoading(true);
    apiRequest<SupervisorNotifPrefs>('/notifications/preferences', { timeoutMs: 8000 })
      .then((res) => {
        if (active && res) {
          const next = {
            mute_shift_start: Boolean(res.mute_shift_start),
            mute_shift_end: Boolean(res.mute_shift_end),
          };
          setPrefs(next);
          AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next)).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [visible]);

  const handleToggle = async (key: keyof SupervisorNotifPrefs, val: boolean) => {
    const prev = prefs;
    const next: SupervisorNotifPrefs = { ...prefs, [key]: val };
    setPrefs(next);
    setSaving(true);
    try {
      await apiRequest<SupervisorNotifPrefs>('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(next),
        timeoutMs: 10000,
      });
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next)).catch(() => {});
    } catch {
      setPrefs(prev);
    } finally {
      setSaving(false);
    }
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.handle} />
          <View style={[styles.headerRow, { flexDirection: rowDir }]}>
            <View style={[styles.iconCircle, { backgroundColor: isDarkMode ? 'rgba(234,88,12,0.16)' : '#ffedd5' }]}>
              <Ionicons name="notifications-off-outline" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>إعدادات الإشعارات</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                تحكّم في إشعارات بدء وإنهاء عمل المناديب
              </Text>
            </View>
            {(loading || saving) && <ActivityIndicator size="small" color={colors.primary} />}
          </View>

          <View style={[styles.group, { backgroundColor: surfaceBg, borderColor: colors.border }]}>
            <View style={[styles.row, { borderBottomColor: colors.border, flexDirection: rowDir }]}>
              <View style={[styles.rowInfo, { flexDirection: rowDir }]}>
                <View style={[styles.rowIcon, { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.15)' : '#dcfce7' }]}>
                  <Ionicons name="play-circle-outline" size={19} color={iconInk} />
                </View>
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>منع إشعارات بدء العمل</Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                    إيقاف وصول إشعارات بدء الشفت للمناديب
                  </Text>
                </View>
              </View>
              <Switch
                value={prefs.mute_shift_start}
                onValueChange={(v) => handleToggle('mute_shift_start', v)}
                trackColor={{ false: '#cbd5e1', true: '#e15200' }}
                thumbColor="#ffffff"
              />
            </View>

            <View style={[styles.row, { borderBottomWidth: 0, flexDirection: rowDir }]}>
              <View style={[styles.rowInfo, { flexDirection: rowDir }]}>
                <View style={[styles.rowIcon, { backgroundColor: isDarkMode ? 'rgba(239,68,68,0.15)' : '#fee2e2' }]}>
                  <Ionicons name="stop-circle-outline" size={19} color={iconInk} />
                </View>
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>منع إشعارات إنهاء العمل</Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                    إيقاف وصول إشعارات إنهاء الشفت للمناديب
                  </Text>
                </View>
              </View>
              <Switch
                value={prefs.mute_shift_end}
                onValueChange={(v) => handleToggle('mute_shift_end', v)}
                trackColor={{ false: '#cbd5e1', true: '#e15200' }}
                thumbColor="#ffffff"
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.doneBtnText}>تم</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 16,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(148,163,184,0.45)',
    alignSelf: 'center',
    marginBottom: 4,
  },
  headerRow: { alignItems: 'center', gap: 12 },
  iconCircle: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  subtitle: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowInfo: { flex: 1, alignItems: 'center', gap: 10 },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11.5, fontWeight: '500', marginTop: 2 },
  doneBtn: { height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  doneBtnText: { color: '#ffffff', fontSize: 14.5, fontWeight: '800' },
});
