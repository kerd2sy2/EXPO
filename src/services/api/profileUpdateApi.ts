import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { apiRequest } from './apiClientCore';
import { API_BASE_URL, getStoredToken, loadStoredToken } from './tokenAndBranchState';

export interface UpdateMyProfilePayload {
  language?: string;
  localized_name?: string;
  nationality?: string;
  iqama_expiration_date?: string;
  license_expiration_date?: string;
  date_of_birth?: string;
  phone?: string;
  personal_image?: string;
  national_id_image?: string;
  driving_license_image?: string;
}

export const updateMyProfileApi = async (
  payload: UpdateMyProfilePayload
): Promise<{ message: string; employee: any }> => {
  return apiRequest('/employees/me/profile', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const uploadProfileMediaApi = async (
  localUri: string,
  category: 'personal' | 'national_id' | 'license' | 'registration' = 'personal'
): Promise<string> => {
  const token = getStoredToken() || (await loadStoredToken());
  const uploadUrl = `${API_BASE_URL}/upload`;

  // Native Android & iOS upload via expo-file-system to avoid Android FormDataPart errors
  if (Platform.OS !== 'web' && typeof FileSystem.uploadAsync === 'function') {
    const uploadResult = await FileSystem.uploadAsync(uploadUrl, localUri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'image',
      parameters: { category },
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    let data: any = {};
    try {
      data = JSON.parse(uploadResult.body || '{}');
    } catch {}
    if (uploadResult.status >= 200 && uploadResult.status < 300) {
      return data?.url || data?.path || data?.file_url || '';
    }
    throw new Error(data?.error || data?.message || 'فشل رفع الصورة');
  }

  const formData = new FormData();
  const filename = localUri.split('/').pop() || `${category}_${Date.now()}.jpg`;
  const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
  const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
  formData.append('image', { uri: localUri, name: filename, type: mime } as any);
  formData.append('category', category);

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || data?.message || 'فشل رفع الصورة');
  return data?.url || data?.path || data?.file_url || '';
};

export const scanEmployeeDocumentApi = async (
  imageUrl: string,
  docType: 'iqama' | 'license' | 'auto' = 'auto'
): Promise<{
  success: boolean;
  doc_type: string;
  name_ar: string;
  name_en: string;
  national_id: string;
  date_of_birth: string;
  iqama_expiration_date: string;
  license_expiration_date: string;
  nationality: string;
}> => {
  return apiRequest('/employees/scan-document', {
    method: 'POST',
    body: JSON.stringify({ image_url: imageUrl, doc_type: docType }),
    timeoutMs: 20000,
  });
};

export const saveMyVehicleRegistrationApi = async (
  imageUrl: string,
  motorcycleNumber?: string
): Promise<{ message: string; registration_image: string; plate_number?: string }> => {
  return apiRequest('/employees/me/vehicle-registration', {
    method: 'POST',
    body: JSON.stringify({
      image_url: imageUrl,
      motorcycle_number: motorcycleNumber || '',
    }),
    timeoutMs: 25000,
  });
};
