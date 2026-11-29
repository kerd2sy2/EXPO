import { NativeModules, Share } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import {
  uploadProfileMediaApi,
  scanEmployeeDocumentApi,
} from '../../../../services/api/profileUpdateApi';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';

/**
 * Copies text to the device clipboard using available native/web bridges,
 * falling back to the system share sheet if no clipboard module is present.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (typeof navigator !== 'undefined' && (navigator as any).clipboard?.writeText) {
      await (navigator as any).clipboard.writeText(clean);
      return true;
    }
    const rn = require('react-native');
    if (rn?.Clipboard?.setString) {
      rn.Clipboard.setString(clean);
      return true;
    }
    if (NativeModules?.Clipboard?.setString) {
      NativeModules.Clipboard.setString(clean);
      return true;
    }
    await Share.share({ message: clean });
    return true;
  } catch {
    return false;
  }
}

export type EmployeeDocKind = 'iqama' | 'license' | 'personal';

export interface PickDocResult {
  uploadedUrl: string;
  iqamaExpirationDate?: string;
  licenseExpirationDate?: string;
  nationalId?: string;
}

/**
 * Opens the native contact picker and returns a normalized Saudi mobile number (or null).
 */
export async function pickContactPhoneNumber(): Promise<string | null> {
  try {
    const Contacts = require('expo-contacts');
    if (!Contacts) throw new Error('UNAVAILABLE');

    const perm = await Contacts.requestPermissionsAsync();
    if (perm.status !== 'granted') {
      showBottomAlert({
        type: 'warning',
        title: 'إذن جهات الاتصال',
        message: 'يرجى السماح بالوصول لجهات الاتصال لاختيار رقم الجوال.',
      });
      return null;
    }

    if (typeof Contacts.presentContactPickerAsync === 'function') {
      const contact = await Contacts.presentContactPickerAsync();
      const rawNumber = contact?.phoneNumbers?.[0]?.number;
      if (!rawNumber) return null;
      let cleaned = toEnglishDigits(String(rawNumber)).replace(/[^\d+]/g, '');
      if (cleaned.startsWith('+966')) cleaned = '0' + cleaned.slice(4);
      else if (cleaned.startsWith('00966')) cleaned = '0' + cleaned.slice(5);
      else if (cleaned.startsWith('966') && cleaned.length >= 12) cleaned = '0' + cleaned.slice(3);
      cleaned = cleaned.replace(/[^\d]/g, '');
      return cleaned || null;
    }

    showBottomAlert({
      type: 'warning',
      title: 'غير مدعوم في هذا الإصدار',
      message: 'يرجى تحديث التطبيق لاستخدام اختيار الرقم من جهات الاتصال.',
    });
    return null;
  } catch {
    showBottomAlert({
      type: 'warning',
      title: 'تعذر فتح جهات الاتصال',
      message: 'تأكد من تفعيل صلاحية جهات الاتصال أو تحديث التطبيق.',
    });
    return null;
  }
}

/**
 * Picks an image from camera or gallery, uploads it, and runs OCR for Iqama/License documents.
 */
export async function pickAndUploadEmployeeDoc(
  kind: EmployeeDocKind,
  fromCamera: boolean
): Promise<PickDocResult | null> {
  const perm = fromCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!perm.granted) {
    showBottomAlert({
      type: 'warning',
      title: 'الإذن مطلوب',
      message: 'يرجى السماح بالوصول للكاميرا أو المعرض.',
    });
    return null;
  }

  const res = fromCamera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });

  if (res.canceled || !res.assets?.[0]?.uri) return null;

  const category = kind === 'personal' ? 'personal' : kind === 'iqama' ? 'national_id' : 'license';
  const uploadedUrl = await uploadProfileMediaApi(res.assets[0].uri, category);
  if (!uploadedUrl) throw new Error('فشل رفع الصورة');

  const result: PickDocResult = { uploadedUrl };

  if (kind === 'iqama' || kind === 'license') {
    const ocr = await scanEmployeeDocumentApi(uploadedUrl, kind).catch(() => null);
    if (ocr?.success) {
      if (kind === 'iqama') {
        if (ocr.iqama_expiration_date) result.iqamaExpirationDate = ocr.iqama_expiration_date;
        if (ocr.national_id) result.nationalId = toEnglishDigits(ocr.national_id);
      } else if (kind === 'license') {
        if (ocr.license_expiration_date) result.licenseExpirationDate = ocr.license_expiration_date;
      }
    }
  }

  return result;
}
