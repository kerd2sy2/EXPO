import { Linking, Platform } from 'react-native';
import * as Application from 'expo-application';
import { API_BASE_URL } from '../api/tokenAndBranchState';
import { Language } from '../../types/delegate';

const PLAY_STORE_PACKAGE_ID = 'com.aams.manadeeb';
const ALLOWED_STORE_HOSTS = new Set([
  'play.google.com',
  'apps.apple.com',
  'expo.dev',
]);

function isAllowedStoreUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_STORE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export interface PlayStoreCheckResult {
  checked: boolean;
  updateAvailable: boolean;
  started: boolean;
  storeVersion?: string;
}

export interface ServerForceUpdateResult {
  forceUpdateRequired: boolean;
  latestVersion?: string;
  storeUrl?: string;
  title?: string;
  message?: string;
  buttonText?: string;
  messageAr?: string;
  messageEn?: string;
}

const compareSemver = (current: string, minRequired: string): number => {
  const a = current.split('.').map((n) => parseInt(n, 10) || 0);
  const b = minRequired.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

/**
 * Checks our backend `/api/v1/app-version` so users on any older build
 * are immediately prompted to update in their active language.
 */
export async function checkServerMinVersion(lang: Language = 'ar'): Promise<ServerForceUpdateResult> {
  if (__DEV__ || Platform.OS === 'web') {
    return { forceUpdateRequired: false };
  }
  // Never block Expo Go during testing (only enforce on standalone production builds)
  if (Application.applicationId && Application.applicationId !== PLAY_STORE_PACKAGE_ID) {
    return { forceUpdateRequired: false };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${API_BASE_URL}/app-version?lang=${lang}&_t=${Date.now()}`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { forceUpdateRequired: false };
    const data = await res.json();
    const loc = data?.localized?.[lang] || null;
    const resolvedTitle = loc?.title || data?.title || undefined;
    const resolvedMessage =
      loc?.message ||
      data?.message ||
      (lang === 'ar' ? data?.message_ar : data?.message_en) ||
      undefined;
    const resolvedButton = loc?.button_text || data?.button_text || undefined;

    const currentVer = String(Application.nativeApplicationVersion || '').trim();
    const blockedList: string[] = Array.isArray(data?.blocked_versions)
      ? data.blocked_versions.map((v: any) => String(v || '').trim())
      : [];
    const isExplicitlyBlocked = Boolean(currentVer && blockedList.includes(currentVer));

    if (Platform.OS === 'android') {
      const currentCode = parseInt(Application.nativeBuildVersion || '0', 10);
      const minCode = Number(data?.min_android_version_code || 0);
      const minAndroidVer = String(data?.min_android_version || data?.latest_android_version || '').trim();
      const belowCode = currentCode > 0 && minCode > 0 && currentCode < minCode;
      const belowSemver = Boolean(currentVer && minAndroidVer && compareSemver(currentVer, minAndroidVer) < 0);
      if (isExplicitlyBlocked || belowCode || belowSemver) {
        return {
          forceUpdateRequired: true,
          latestVersion: data?.latest_android_version,
          storeUrl: isAllowedStoreUrl(data?.play_store_url) ? data.play_store_url.trim() : undefined,
          title: resolvedTitle,
          message: resolvedMessage,
          buttonText: resolvedButton,
          messageAr: data?.message_ar,
          messageEn: data?.message_en,
        };
      }
    } else if (Platform.OS === 'ios') {
      const minVer = String(data?.min_ios_version || '').trim();
      if (isExplicitlyBlocked || (currentVer && minVer && compareSemver(currentVer, minVer) < 0)) {
        return {
          forceUpdateRequired: true,
          latestVersion: minVer,
          storeUrl: isAllowedStoreUrl(data?.play_store_url) ? data.play_store_url.trim() : undefined,
          title: resolvedTitle,
          message: resolvedMessage,
          buttonText: resolvedButton,
          messageAr: data?.message_ar,
          messageEn: data?.message_en,
        };
      }
    }
    return { forceUpdateRequired: false };
  } catch {
    return { forceUpdateRequired: false };
  }
}

function loadInAppUpdatesModule(): {
  SpInAppUpdates: any;
  IAUUpdateKind: { FLEXIBLE: number; IMMEDIATE: number };
} | null {
  if (Platform.OS !== 'android') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('sp-react-native-in-app-updates');
    const SpInAppUpdates = mod?.default || mod;
    const IAUUpdateKind = mod?.IAUUpdateKind || { FLEXIBLE: 0, IMMEDIATE: 1 };
    if (typeof SpInAppUpdates !== 'function') return null;
    return { SpInAppUpdates, IAUUpdateKind };
  } catch {
    return null;
  }
}

export async function openPlayStorePage(customUrl?: string): Promise<void> {
  const marketUrl = `market://details?id=${PLAY_STORE_PACKAGE_ID}`;
  const defaultWebUrl = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE_ID}`;
  const webUrl = isAllowedStoreUrl(customUrl) ? customUrl!.trim() : defaultWebUrl;
  try {
    const canOpen = Platform.OS === 'android' ? await Linking.canOpenURL(marketUrl) : false;
    await Linking.openURL(canOpen ? marketUrl : webUrl);
  } catch {
    await Linking.openURL(webUrl).catch(() => {});
  }
}

export async function checkAndStartPlayStoreUpdate(): Promise<PlayStoreCheckResult> {
  if (Platform.OS !== 'android' || __DEV__) {
    return { checked: false, updateAvailable: false, started: false };
  }
  const mod = loadInAppUpdatesModule();
  if (!mod) {
    return { checked: false, updateAvailable: false, started: false };
  }
  try {
    const inAppUpdates = new mod.SpInAppUpdates(false);
    const result = await inAppUpdates.checkNeedsUpdate();
    if (result && result.shouldUpdate) {
      await inAppUpdates.startUpdate({ updateType: mod.IAUUpdateKind.IMMEDIATE });
      return { checked: true, updateAvailable: true, started: true, storeVersion: result.storeVersion };
    }
    return { checked: true, updateAvailable: false, started: false };
  } catch (err) {
    console.log('[playStoreUpdateService] Play Store check skipped/failed:', err);
    return { checked: false, updateAvailable: false, started: false };
  }
}
