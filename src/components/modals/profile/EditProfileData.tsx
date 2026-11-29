import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../types/delegate';
import {
  formatImageUrl,
  scanEmployeeDocumentApi,
  updateMyProfileApi,
  uploadProfileMediaApi,
} from '../../../services/api';
import { EDIT_PROFILE_COPY } from './editProfileHelpers';
import type { ProfileEditFieldMode } from '../../../screens/profile/ProfileEditDataCard';

interface EditProfileDataSheetProps {
  visible: boolean;
  mode: ProfileEditFieldMode;
  employee: EmployeeProfile;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
  onSaved: (updated: EmployeeProfile) => void;
}

const DOC_NOTE: Record<Language, { iqamaTitle: string; licTitle: string; hint: string; pickIqama: string; pickLic: string; extracted: string; needImg: string }> = {
  ar: {
    iqamaTitle: 'تحديث صورة الإقامة',
    licTitle: 'تحديث صورة رخصة القيادة',
    hint: 'ارفع صورة الوثيقة ليتم قصّها واستخراج تاريخ الانتهاء تلقائياً. تعديل التاريخ يدوياً متاح للمشرفين والإدارة فقط.',
    pickIqama: 'اختيار صورة الإقامة من المعرض',
    pickLic: 'اختيار صورة الرخصة من المعرض',
    extracted: 'تاريخ الانتهاء المستخرج',
    needImg: 'يرجى اختيار صورة الوثيقة أولاً',
  },
  en: {
    iqamaTitle: 'Update Iqama Photo',
    licTitle: 'Update Driving License Photo',
    hint: 'Upload your document to auto-crop and extract its expiry date. Manual date edits are restricted to supervisors & management.',
    pickIqama: 'Select Iqama Photo',
    pickLic: 'Select License Photo',
    extracted: 'Extracted Expiry Date',
    needImg: 'Please select a document photo first',
  },
  ur: {
    iqamaTitle: 'اقامہ کی تصویر اپ ڈیٹ کریں',
    licTitle: 'ڈرائیونگ لائسنس کی تصویر اپ ڈیٹ کریں',
    hint: 'دستاویز کی تصویر اپ لوڈ کریں تاکہ میعاد خودکار طریقے سے درج ہو۔ دستی ترمیم صرف سپروائزر اور انتظامیہ کے لیے ہے۔',
    pickIqama: 'اقامہ کی تصویر منتخب کریں',
    pickLic: 'لائسنس کی تصویر منتخب کریں',
    extracted: 'میعاد کی تاریخ',
    needImg: 'براہ کرم پہلے تصویر منتخب کریں',
  },
  bn: {
    iqamaTitle: 'ইকামার ছবি আপডেট করুন',
    licTitle: 'ড্রাইভিং লাইসেন্সের ছবি আপডেট করুন',
    hint: 'মেয়াদ স্বয়ংক্রিয়ভাবে বের করতে নথির ছবি আপলোড করুন। ম্যানুয়াল পরিবর্তন শুধুমাত্র সুপারভাইজার ও ম্যানেজমেন্টের জন্য।',
    pickIqama: 'ইকামার ছবি নির্বাচন করুন',
    pickLic: 'লাইসেন্সের ছবি নির্বাচন করুন',
    extracted: 'মেয়াদ শেষের তারিখ',
    needImg: 'অনুগ্রহ করে প্রথমে ছবি নির্বাচন করুন',
  },
};

export const EditProfileDataSheet: React.FC<EditProfileDataSheetProps> = ({
  visible,
  mode,
  employee,
  lang,
  colors,
  isDarkMode,
  isRTL,
  onClose,
  onSaved,
}) => {
  const insets = useSafeAreaInsets();
  const c = EDIT_PROFILE_COPY[lang] || EDIT_PROFILE_COPY.ar;
  const dn = DOC_NOTE[lang] || DOC_NOTE.ar;

  const [phone, setPhone] = useState('');
  const [docImageUrl, setDocImageUrl] = useState('');
  const [extractedDate, setExtractedDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEv, (e) => setKeyboardHeight(e.endCoordinates?.height || 0));
    const s2 = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    setError('');
    setDocImageUrl('');
    setExtractedDate('');
    if (mode === 'phone') {
      setPhone((employee.phone || '').trim());
    }
  }, [visible, mode, employee]);

  const handlePickDocument = async () => {
    if (mode === 'phone') return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') return;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (picked.canceled || !picked.assets?.[0]?.uri) return;

      setScanning(true);
      setError('');
      setExtractedDate('');

      const category = mode === 'iqama' ? 'national_id' : 'license';
      const uploadedUrl = await uploadProfileMediaApi(picked.assets[0].uri, category);
      if (!uploadedUrl) throw new Error(c.errFail);

      const ocr = await scanEmployeeDocumentApi(uploadedUrl, mode);
      const foundDate = mode === 'iqama' ? ocr?.iqama_expiration_date : ocr?.license_expiration_date;
      setDocImageUrl(uploadedUrl);
      if (foundDate) setExtractedDate(foundDate);
    } catch (e: any) {
      setDocImageUrl('');
      setExtractedDate('');
      setError(e?.message || c.errFail);
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async () => {
    const payload: Record<string, string> = {};
    if (mode === 'phone') {
      const cleanPhone = phone.trim();
      if (cleanPhone.length < 8) {
        setError(lang === 'ar' ? 'يرجى إدخال رقم هاتف صحيح' : 'Please enter a valid phone number');
        return;
      }
      payload.phone = cleanPhone;
    } else {
      if (!docImageUrl) {
        setError(dn.needImg);
        return;
      }
      if (mode === 'iqama') {
        payload.national_id_image = docImageUrl;
      } else {
        payload.driving_license_image = docImageUrl;
      }
    }

    try {
      setSaving(true);
      setError('');
      const res = await updateMyProfileApi(payload);
      const serverEmp = res?.employee || {};
      const updatedEmp: EmployeeProfile = {
        ...employee,
        ...serverEmp,
        ...(mode === 'phone' ? { phone: payload.phone } : {}),
        ...(mode === 'iqama' ? { national_id_image: docImageUrl } : {}),
        ...(mode === 'license' ? { driving_license_image: docImageUrl } : {}),
      };
      onSaved(updatedEmp);
      onClose();
    } catch (e: any) {
      setError(e?.message || c.errFail);
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  const sheetTitle = mode === 'phone' ? c.phoneLabel : mode === 'iqama' ? dn.iqamaTitle : dn.licTitle;
  const headerIcon = mode === 'phone' ? 'call-outline' : mode === 'iqama' ? 'id-card-outline' : 'car-outline';
  const previewUri = docImageUrl ? formatImageUrl(docImageUrl) : null;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={saving || scanning ? undefined : onClose}>
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                marginBottom: Platform.OS === 'android' ? keyboardHeight : 0,
                paddingBottom: keyboardHeight > 0 ? 20 : Math.max(22, insets.bottom + 14),
              },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.handle, { backgroundColor: isDarkMode ? '#334155' : '#cbd5e1' }]} />

            <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.primary + '1c' }]}>
                <Ionicons name={headerIcon} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.title, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left', flex: 1 }]}>
                {sheetTitle}
              </Text>
            </View>

            {mode === 'phone' ? (
              <TextInput
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/[^0-9+]/g, ''))}
                placeholder={c.phonePlaceholder}
                placeholderTextColor="#94a3b8"
                keyboardType="phone-pad"
                autoFocus
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              />
            ) : (
              <>
                <View style={[styles.hintBox, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc', borderColor: colors.border }]}>
                  <Text style={[styles.hintText, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                    {dn.hint}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handlePickDocument}
                  disabled={scanning}
                  activeOpacity={0.82}
                  style={[styles.uploadBox, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '55' }]}
                >
                  {scanning ? (
                    <View style={styles.uploadCenter}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={[styles.uploadTxt, { color: colors.primary }]}>{c.scanning}</Text>
                    </View>
                  ) : previewUri ? (
                    <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="contain" />
                  ) : (
                    <View style={styles.uploadCenter}>
                      <Ionicons name="cloud-upload-outline" size={30} color={colors.primary} />
                      <Text style={[styles.uploadTxt, { color: colors.primary }]}>
                        {mode === 'iqama' ? dn.pickIqama : dn.pickLic}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                {extractedDate ? (
                  <View style={[styles.extractedRow, { flexDirection: isRTL ? 'row-reverse' : 'row', backgroundColor: isDarkMode ? 'rgba(16,185,129,0.14)' : '#ecfdf5', borderColor: '#10b98144' }]}>
                    <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                    <Text style={styles.extractedLbl}>{dn.extracted}:</Text>
                    <Text style={styles.extractedVal}>{extractedDate}</Text>
                  </View>
                ) : null}
              </>
            )}

            {error ? <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left' }]}>{error}</Text> : null}

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving || scanning || (mode !== 'phone' && !docImageUrl)}
              activeOpacity={0.85}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: saving || scanning || (mode !== 'phone' && !docImageUrl) ? 0.55 : 1,
                },
              ]}
            >
              {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.saveBtnText}>{c.saveBtn}</Text>}
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 10 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { alignItems: 'center', gap: 12, marginBottom: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  input: { height: 48, borderRadius: 13, borderWidth: 1.2, paddingHorizontal: 14, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  hintBox: { borderRadius: 12, borderWidth: 1, padding: 11, marginBottom: 12 },
  hintText: { fontSize: 12, lineHeight: 18, fontWeight: '600' },
  uploadBox: { height: 150, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', marginBottom: 10 },
  uploadCenter: { alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  uploadTxt: { fontSize: 13.5, fontWeight: '800', textAlign: 'center' },
  previewImg: { width: '100%', height: '100%' },
  extractedRow: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, alignItems: 'center', gap: 6, marginBottom: 4 },
  extractedLbl: { color: '#059669', fontSize: 12.5, fontWeight: '700' },
  extractedVal: { color: '#047857', fontSize: 13.5, fontWeight: '900' },
  errorText: { color: '#ef4444', fontSize: 12, fontWeight: '700', marginTop: 8 },
  saveBtn: { height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  saveBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
