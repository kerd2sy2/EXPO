import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../types/delegate';
import { saveMyVehicleRegistrationApi, uploadProfileMediaApi } from '../../../services/api';

const SNOOZE_48H_MS = 48 * 60 * 60 * 1000;

export const getIstimaraSnoozeKey = (empId: string, rawPlate: string): string =>
  `@aams_istimara_snooze_${empId}_${(rawPlate || '').trim()}`;

export const isIstimaraSnoozed = async (empId: string, rawPlate: string): Promise<boolean> => {
  try {
    const raw = await AsyncStorage.getItem(getIstimaraSnoozeKey(empId, rawPlate));
    if (!raw) return false;
    return Date.now() < Number(raw);
  } catch {
    return false;
  }
};

export const snoozeIstimaraFor48h = async (empId: string, rawPlate: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(getIstimaraSnoozeKey(empId, rawPlate), String(Date.now() + SNOOZE_48H_MS));
  } catch {}
};

interface UploadIstimaraSheetProps {
  visible: boolean;
  employeeId: string;
  bikePlateDisplay: string;
  rawBikePlate: string;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
  onSaved: (registrationImageUrl: string) => void;
}

const COPY: Record<
  Language,
  {
    badge: string;
    title: string;
    subtitle: string;
    step1: string;
    step2: string;
    cameraBtn: string;
    galleryBtn: string;
    verifying: string;
    laterBtn: string;
    errFail: string;
  }
> = {
  ar: {
    badge: 'وثيقة مطلوبة للدباب',
    title: 'استمارة الدباب غير مرفقة',
    subtitle: 'صوّر رخصة السير (الاستمارة) مرة واحدة فقط ليتم التحقق من رقم اللوحة وحفظها دائماً على هذا الدباب.',
    step1: 'تحقق ذكي تلقائي من رقم اللوحة',
    step2: 'حفظ دائم لجميع المناديب على نفس الدباب',
    cameraBtn: 'تصوير الاستمارة الآن',
    galleryBtn: 'اختيار من المعرض',
    verifying: 'جارٍ فحص الاستمارة والتحقق من رقم اللوحة...',
    laterBtn: 'تذكيري لاحقاً',
    errFail: 'تعذر حفظ الاستمارة، حاول مرة أخرى',
  },
  en: {
    badge: 'Required Bike Document',
    title: 'Bike Registration Missing',
    subtitle: 'Capture the bike registration (Istimara) once to verify the plate number and save it permanently for this bike.',
    step1: 'Automatic AI plate verification',
    step2: 'Saved permanently for all drivers on this bike',
    cameraBtn: 'Capture Istimara Now',
    galleryBtn: 'Choose from Gallery',
    verifying: 'Verifying plate number on Istimara...',
    laterBtn: 'Remind Me Later',
    errFail: 'Could not save registration, please try again',
  },
  ur: {
    badge: 'بائیک کی لازمی دستاویز',
    title: 'بائیک کا استمارہ موجود نہیں',
    subtitle: 'استمارہ کی تصویر ایک بار لیں تاکہ پلیٹ نمبر کی تصدیق ہو کر اسے مستقل محفوظ کیا جا سکے۔',
    step1: 'پلیٹ نمبر کی خودکار تصدیق',
    step2: 'اس بائیک کے تمام ڈرائیورز کے لیے مستقل محفوظ',
    cameraBtn: 'ابھی تصویر لیں',
    galleryBtn: 'گیلری سے منتخب کریں',
    verifying: 'استمارہ اور پلیٹ نمبر کی تصدیق ہو رہی ہے...',
    laterBtn: 'بعد میں یاد دلائیں',
    errFail: 'استمارہ محفوظ نہیں ہو سکا، دوبارہ کوشش کریں',
  },
  bn: {
    badge: 'বাইকের প্রয়োজনীয় নথি',
    title: 'বাইকের ইস্তিমারা নেই',
    subtitle: 'প্লেট নম্বর যাচাই করে স্থায়ীভাবে সংরক্ষণ করতে একবার ইস্তিমারার ছবি তুলুন।',
    step1: 'স্বয়ংক্রিয় প্লেট নম্বর যাচাইকরণ',
    step2: 'এই বাইকের সব ড্রাইভারের জন্য স্থায়ী সংরক্ষণ',
    cameraBtn: 'এখনই ছবি তুলুন',
    galleryBtn: 'গ্যালারি থেকে নিন',
    verifying: 'ইস্তিমারা ও প্লেট নম্বর যাচাই হচ্ছে...',
    laterBtn: 'পরে মনে করিয়ে দিন',
    errFail: 'ইস্তিমারা সংরক্ষণ করা যায়নি, আবার চেষ্টা করুন',
  },
};

export const UploadIstimaraSheet: React.FC<UploadIstimaraSheetProps> = ({
  visible,
  employeeId,
  bikePlateDisplay,
  rawBikePlate,
  lang,
  colors,
  isDarkMode,
  isRTL,
  onClose,
  onSaved,
}) => {
  const insets = useSafeAreaInsets();
  const c = COPY[lang] || COPY.ar;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSnoozeClose = async () => {
    if (busy) return;
    await snoozeIstimaraFor48h(employeeId, rawBikePlate);
    onClose();
  };

  const handleCapture = async (useCamera: boolean) => {
    try {
      setError('');
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') return;

      const picked = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });

      if (picked.canceled || !picked.assets?.[0]?.uri) return;

      setBusy(true);
      const uploadedUrl = await uploadProfileMediaApi(picked.assets[0].uri, 'registration');
      if (!uploadedUrl) throw new Error(c.errFail);

      const res = await saveMyVehicleRegistrationApi(uploadedUrl, rawBikePlate);
      onSaved(res?.registration_image || uploadedUrl);
      onClose();
    } catch (e: any) {
      setError(e?.message || c.errFail);
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0';

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={handleSnoozeClose}>
      <Pressable style={styles.backdrop} onPress={handleSnoozeClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: Math.max(20, insets.bottom + 12),
            },
          ]}
          onPress={() => {}}
        >
          <View style={[styles.handle, { backgroundColor: isDarkMode ? '#334155' : '#cbd5e1' }]} />

          {/* Hero Icon + Badge */}
          <View style={[styles.heroRing, { backgroundColor: colors.primary + '14' }]}>
            <View style={[styles.heroInner, { backgroundColor: colors.primary + '24' }]}>
              <MaterialCommunityIcons name="card-account-details-outline" size={30} color={colors.primary} />
            </View>
          </View>

          <View style={[styles.topBadge, { backgroundColor: colors.primary + '16' }]}>
            <Text style={[styles.topBadgeTxt, { color: colors.primary }]}>{c.badge}</Text>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>{c.title}</Text>

          {bikePlateDisplay ? (
            <View style={[styles.plateCard, { backgroundColor: surfaceBg, borderColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.plateIconBox, { backgroundColor: colors.primary + '18' }]}>
                <Ionicons name="bicycle" size={18} color={colors.primary} />
              </View>
              <Text style={[styles.plateTxt, { color: colors.textPrimary }]}>{bikePlateDisplay}</Text>
            </View>
          ) : null}

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{c.subtitle}</Text>

          {/* Clean Feature Highlights */}
          <View style={[styles.stepsBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
            <View style={[styles.stepRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#10b981" />
              <Text style={[styles.stepTxt, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>{c.step1}</Text>
            </View>
            <View style={[styles.stepDivider, { backgroundColor: surfaceBorder }]} />
            <View style={[styles.stepRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="cloud-done-outline" size={16} color="#3b82f6" />
              <Text style={[styles.stepTxt, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>{c.step2}</Text>
            </View>
          </View>

          {busy ? (
            <View style={[styles.busyBox, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '33' }]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.busyTxt, { color: colors.primary }]}>{c.verifying}</Text>
            </View>
          ) : (
            <View style={styles.actions}>
              <TouchableOpacity
                activeOpacity={0.86}
                onPress={() => handleCapture(true)}
                style={[styles.primaryBtn, { backgroundColor: colors.primary, flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              >
                <Ionicons name="camera" size={20} color="#ffffff" />
                <Text style={styles.primaryBtnTxt}>{c.cameraBtn}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleCapture(false)}
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: surfaceBg,
                    borderColor: surfaceBorder,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Ionicons name="images-outline" size={18} color={colors.textPrimary} />
                <Text style={[styles.secondaryBtnTxt, { color: colors.textPrimary }]}>{c.galleryBtn}</Text>
              </TouchableOpacity>
            </View>
          )}

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={styles.errorTxt}>{error}</Text>
            </View>
          ) : null}

          {!busy && (
            <TouchableOpacity onPress={handleSnoozeClose} activeOpacity={0.7} style={styles.laterBtn}>
              <Text style={[styles.laterTxt, { color: colors.textSecondary }]}>{c.laterBtn}</Text>
            </TouchableOpacity>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.58)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, paddingHorizontal: 22, paddingTop: 10, alignItems: 'center' },
  handle: { width: 42, height: 4, borderRadius: 2, marginBottom: 16 },
  heroRing: { width: 76, height: 76, borderRadius: 38, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  heroInner: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  topBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginBottom: 8 },
  topBadgeTxt: { fontSize: 11.5, fontWeight: '800' },
  title: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  plateCard: { alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  plateIconBox: { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  plateTxt: { fontSize: 14.5, fontWeight: '800', letterSpacing: 0.4 },
  subtitle: { fontSize: 12.5, lineHeight: 19, textAlign: 'center', marginBottom: 14, paddingHorizontal: 4 },
  stepsBox: { width: '100%', borderRadius: 14, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 9, marginBottom: 16 },
  stepRow: { alignItems: 'center', gap: 9, paddingVertical: 4 },
  stepTxt: { fontSize: 12, fontWeight: '700', flex: 1 },
  stepDivider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  busyBox: { width: '100%', borderRadius: 14, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 6 },
  busyTxt: { fontSize: 13, fontWeight: '700' },
  actions: { width: '100%', gap: 10 },
  primaryBtn: { height: 50, borderRadius: 15, justifyContent: 'center', alignItems: 'center', gap: 8 },
  primaryBtnTxt: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  secondaryBtn: { height: 46, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  secondaryBtnTxt: { fontSize: 14, fontWeight: '700' },
  errorBox: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, marginTop: 10 },
  errorTxt: { color: '#ef4444', fontSize: 12, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  laterBtn: { paddingVertical: 10, paddingHorizontal: 22, marginTop: 4 },
  laterTxt: { fontSize: 13.5, fontWeight: '700' },
});
