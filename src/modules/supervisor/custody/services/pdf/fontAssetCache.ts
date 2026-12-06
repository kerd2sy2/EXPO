import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { CustodyDayData } from '../../../../../shared/services/custodyApi';
import { formatImageUrl, getActiveBranchId, getActiveBranchName } from '../../../../../services/api';
import { SAUDI_RIYAL_SYMBOL_PNG_BASE64 } from '../../../../../constants/saudiRiyalSymbolBase64';

const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
export const base64ToUint8Array = (b64: string): Uint8Array => {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  let bufferLength = b64.length * 0.75;
  if (b64[b64.length - 1] === '=') {
    bufferLength--;
    if (b64[b64.length - 2] === '=') bufferLength--;
  }
  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < b64.length; i += 4) {
    const enc1 = chars.indexOf(b64[i]);
    const enc2 = chars.indexOf(b64[i + 1]);
    const enc3 = chars.indexOf(b64[i + 2]);
    const enc4 = chars.indexOf(b64[i + 3]);
    bytes[p++] = (enc1 << 2) | (enc2 >> 4);
    if (enc3 !== 64 && enc3 !== -1) bytes[p++] = ((enc2 & 15) << 4) | (enc3 >> 2);
    if (enc4 !== 64 && enc4 !== -1) bytes[p++] = ((enc3 & 3) << 6) | enc4;
  }
  return bytes;
};

const memoryImageCache = new Map<string, { bytes: Uint8Array; isJpg: boolean }>();

const getCacheFilenameForUrl = (url: string): string => {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash << 5) - hash + url.charCodeAt(i);
    hash |= 0;
  }
  const isPng = url.toLowerCase().includes('.png');
  return `${FileSystem.cacheDirectory}inv_cache_${Math.abs(hash)}.${isPng ? 'png' : 'jpg'}`;
};

export const evictImageCache = (url?: string): void => {
  if (!url) {
    memoryImageCache.clear();
    return;
  }
  memoryImageCache.delete(url);
  try {
    const formatted = formatImageUrl(url);
    if (formatted) {
      memoryImageCache.delete(formatted);
      FileSystem.deleteAsync(getCacheFilenameForUrl(formatted), { idempotent: true }).catch(() => {});
    }
  } catch (_) {}
};

export const fetchImageBytes = async (
  url: string,
  forceFresh = false
): Promise<{ bytes: Uint8Array; isJpg: boolean } | null> => {
  if (!url) return null;
  if (!forceFresh && memoryImageCache.has(url)) {
    return memoryImageCache.get(url)!;
  }
  try {
    const formatted = formatImageUrl(url);
    if (!formatted) return null;

    const isPng = formatted.toLowerCase().endsWith('.png');
    const isJpg = !isPng;

    const readNormalizedBytes = async (localPath: string): Promise<Uint8Array> => {
      try {
        const manip = await manipulateAsync(localPath, [], {
          compress: 0.88,
          format: isPng ? SaveFormat.PNG : SaveFormat.JPEG,
          base64: true,
        });
        if (manip.base64) return base64ToUint8Array(manip.base64);
      } catch (manipErr) {
        console.warn('[PDF] Failed to normalize image orientation via manipulator:', manipErr);
      }
      const b64 = await FileSystem.readAsStringAsync(localPath, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return base64ToUint8Array(b64);
    };

    if (formatted.startsWith('file://')) {
      const bytes = await readNormalizedBytes(formatted);
      const result = { bytes, isJpg };
      memoryImageCache.set(url, result);
      return result;
    }

    const diskPath = getCacheFilenameForUrl(formatted);
    if (!forceFresh) {
      const fileInfo = await FileSystem.getInfoAsync(diskPath);
      if (fileInfo.exists && fileInfo.size > 0) {
        const bytes = await readNormalizedBytes(diskPath);
        const result = { bytes, isJpg };
        memoryImageCache.set(url, result);
        return result;
      }
    } else {
      await FileSystem.deleteAsync(diskPath, { idempotent: true }).catch(() => {});
      memoryImageCache.delete(url);
    }

    const downloadRes = await FileSystem.downloadAsync(formatted, diskPath);
    if (downloadRes.status !== 200) return null;

    const bytes = await readNormalizedBytes(diskPath);
    const result = { bytes, isJpg };
    memoryImageCache.set(url, result);
    return result;
  } catch (err) {
    console.warn('[PDF] Failed to download invoice image:', err);
    return null;
  }
};

let cachedRegularBytes: Uint8Array | null = null;
let cachedBoldBytes: Uint8Array | null = null;
let cachedLogoBytes: Uint8Array | null = null;
let cachedRiyalBytes: Uint8Array | null = null;
let cachedSignatureBytes: Uint8Array | null = null;

export const getFontRegularBytes = async (): Promise<Uint8Array> => {
  if (cachedRegularBytes) return cachedRegularBytes;
  const regularAsset = Asset.fromModule(require('../../../../../../assets/fonts/Tahoma.ttf'));
  if (!regularAsset.localUri) await regularAsset.downloadAsync();
  const regularB64 = await FileSystem.readAsStringAsync(regularAsset.localUri || regularAsset.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  cachedRegularBytes = base64ToUint8Array(regularB64);
  return cachedRegularBytes;
};

export const getFontBoldBytes = async (): Promise<Uint8Array> => {
  if (cachedBoldBytes) return cachedBoldBytes;
  const boldAsset = Asset.fromModule(require('../../../../../../assets/fonts/Tahoma-Bold.ttf'));
  if (!boldAsset.localUri) await boldAsset.downloadAsync();
  const boldB64 = await FileSystem.readAsStringAsync(boldAsset.localUri || boldAsset.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  cachedBoldBytes = base64ToUint8Array(boldB64);
  return cachedBoldBytes;
};

export const getLogoBytes = async (): Promise<Uint8Array | null> => {
  if (cachedLogoBytes) return cachedLogoBytes;
  try {
    const logoAsset = Asset.fromModule(require('../../../../../../assets/images/brand/logo.png'));
    if (!logoAsset.localUri) await logoAsset.downloadAsync();
    const logoB64 = await FileSystem.readAsStringAsync(logoAsset.localUri || logoAsset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    cachedLogoBytes = base64ToUint8Array(logoB64);
    return cachedLogoBytes;
  } catch {
    return null;
  }
};

export const getSignatureBytes = async (): Promise<Uint8Array | null> => {
  if (cachedSignatureBytes) return cachedSignatureBytes;
  try {
    const sigAsset = Asset.fromModule(require('../../../../../../assets/images/brand/supervisor_signature.png'));
    if (!sigAsset.localUri) await sigAsset.downloadAsync();
    const sigB64 = await FileSystem.readAsStringAsync(sigAsset.localUri || sigAsset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    cachedSignatureBytes = base64ToUint8Array(sigB64);
    return cachedSignatureBytes;
  } catch {
    return null;
  }
};

export const getRiyalBytes = async (): Promise<Uint8Array | null> => {
  if (cachedRiyalBytes) return cachedRiyalBytes;
  try {
    cachedRiyalBytes = base64ToUint8Array(SAUDI_RIYAL_SYMBOL_PNG_BASE64);
    return cachedRiyalBytes;
  } catch {
    try {
      const riyalAsset = Asset.fromModule(require('../../../../../../assets/images/symbols/saudi_riyal_pdf.png'));
      if (!riyalAsset.localUri) await riyalAsset.downloadAsync();
      const riyalB64 = await FileSystem.readAsStringAsync(riyalAsset.localUri || riyalAsset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      cachedRiyalBytes = base64ToUint8Array(riyalB64);
      return cachedRiyalBytes;
    } catch {
      return null;
    }
  }
};

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

const getArabicWeekdayName = (dateStr: string): string => {
  const parts = String(dateStr || '').trim().split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    if (!isNaN(d.getTime())) return ARABIC_WEEKDAYS[d.getDay()] || '';
  }
  return '';
};

const resolveBranchLabelForFilename = (
  branchId?: string | null,
  branchName?: string | null
): string => {
  const id = String(branchId || '').trim().toLowerCase();
  const name = String(branchName || '').trim();
  if (id === '0b52c83c-4a37-4950-8040-fcb00fa718b3') return 'فرع 1';
  if (id === '33b1e65f-074c-4c51-af38-32e13c1fb9a6') return 'فرع 2';
  if (name.includes('الأول') || name.includes('الاول') || /(?:^|\s|-)1(?:\s|$)/.test(name)) {
    return 'فرع 1';
  }
  if (name.includes('الثاني') || name.includes('الثانى') || /(?:^|\s|-)2(?:\s|$)/.test(name)) {
    return 'فرع 2';
  }
  return name.replace(/[/\\:*?"<>|]/g, '').trim();
};

export function buildCustodyPdfFilename(
  day: CustodyDayData,
  branchMeta?: { branchId?: string | null; branchName?: string | null; user?: any }
): string {
  const cleanDate = String(day.date || '').trim().replace(/[/\\:*?"<>|]/g, '-');
  const dayName = getArabicWeekdayName(cleanDate);
  const resolvedBranchId =
    branchMeta?.branchId ||
    day.branch_id ||
    branchMeta?.user?.branch_id ||
    branchMeta?.user?.admin?.branch_id ||
    branchMeta?.user?.employee?.branch_id ||
    getActiveBranchId() ||
    null;
  const resolvedBranchName =
    branchMeta?.branchName ||
    day.branch_name ||
    branchMeta?.user?.branch_name ||
    getActiveBranchName() ||
    null;
  const branchLabel = resolveBranchLabelForFilename(resolvedBranchId, resolvedBranchName);

  const parts = ['العهدة اليومية'];
  if (dayName) parts.push(`يوم ${dayName}`);
  if (cleanDate) parts.push(cleanDate);
  if (branchLabel) parts.push(branchLabel);
  return `${parts.join(' ')}.pdf`;
}

export async function invalidateCustodyPdfCache(dateStr?: string): Promise<void> {
  try {
    if (!FileSystem.documentDirectory) return;
    const cleanDate = dateStr ? String(dateStr).trim() : '';
    const files = await FileSystem.readDirectoryAsync(FileSystem.documentDirectory);
    for (const f of files) {
      if ((f.startsWith('custody_report_') || f.startsWith('العهدة اليومية')) && f.endsWith('.pdf')) {
        if (!cleanDate || f.includes(cleanDate)) {
          await FileSystem.deleteAsync(`${FileSystem.documentDirectory}${f}`, { idempotent: true }).catch(() => {});
        }
      }
    }
  } catch (err) {
    console.warn('[PDF] Failed to invalidate PDF cache:', err);
  }
}

export function getCustodyPdfCacheUri(
  day: CustodyDayData,
  _customLedgerUrl?: string,
  branchMeta?: { branchId?: string | null; branchName?: string | null; user?: any }
): string {
  const filename = buildCustodyPdfFilename(day, branchMeta);
  return `${FileSystem.documentDirectory}${filename}`;
}
