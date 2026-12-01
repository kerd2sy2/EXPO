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
 * Normalizes any raw phone string into a local Saudi mobile format (05XXXXXXXX).
 */
function normalizeSaudiPhone(rawNumber: string): string {
  let cleaned = toEnglishDigits(String(rawNumber)).replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+966')) cleaned = '0' + cleaned.slice(4);
  else if (cleaned.startsWith('00966')) cleaned = '0' + cleaned.slice(5);
  else if (cleaned.startsWith('966') && cleaned.length >= 12) cleaned = '0' + cleaned.slice(3);
  else if (cleaned.startsWith('5') && cleaned.length === 9) cleaned = '0' + cleaned;
  return cleaned.replace(/[^\d]/g, '');
}

/**
 * Opens the native contact picker and returns a normalized Saudi mobile number (or null).
 * Uses the expo-contacts SDK 58 API (`Contact.presentPicker`) — the legacy root
 * `presentContactPickerAsync` throws at runtime in SDK 58.
 */
export async function pickContactPhoneNumber(): Promise<string | null> {
  try {
    const Contacts = require('expo-contacts');
    if (!Contacts?.Contact?.presentPicker) throw new Error('UNAVAILABLE');

    const perm = await Contacts.requestPermissionsAsync();
    if (perm.status !== 'granted') {
      showBottomAlert({
        type: 'warning',
        title: 'إذن جهات الاتصال',
        message: 'يرجى السماح بالوصول لجهات الاتصال لاختيار رقم الجوال.',
      });
      return null;
    }

    const contact = await Contacts.Contact.presentPicker();
    if (!contact) return null; // user cancelled

    const phones: Array<{ number?: string }> = (await contact.getPhones().catch(() => [])) || [];
    const numbers = phones
      .map((p) => normalizeSaudiPhone(p?.number || ''))
      .filter((n) => n.length > 0);

    if (numbers.length === 0) {
      showBottomAlert({
        type: 'warning',
        title: 'لا يوجد رقم',
        message: 'جهة الاتصال المختارة لا تحتوي على رقم جوال.',
      });
      return null;
    }

    // Prefer a Saudi mobile number (05XXXXXXXX) when the contact has several numbers
    return numbers.find((n) => /^05\d{8}$/.test(n)) || numbers[0];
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
