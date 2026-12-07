import { useEffect, useState } from 'react';
import { ImageSourcePropType } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../../services/api/tokenAndBranchState';

const BRAND_CACHE_KEY = '@aams_public_brand_settings_v2';
const FALLBACK_LOGO = require('../../../assets/images/brand/logo.png');

interface CachedBrandSettings {
  logoUrl: string;
  siteName: string;
}

let memoryBrand: CachedBrandSettings | null = null;
let inflightFetch: Promise<CachedBrandSettings | null> | null = null;
const failedLogoUrls = new Set<string>();
const listeners = new Set<(val: CachedBrandSettings) => void>();

function isSupportedImageUrl(url: string): boolean {
  const lower = url.toLowerCase().split('?')[0];
  if (lower.endsWith('.svg') || lower.startsWith('data:image/svg')) {
    return false;
  }
  return true;
}

function resolveRemoteLogoUrl(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || !isSupportedImageUrl(trimmed)) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  // Only resolve relative paths actually served by the backend API (/uploads/... or /api/...).
  // Dashboard-local static paths such as "/logo.png" return 404 on the API origin and should use FALLBACK_LOGO.
  const normalized = trimmed.replace(/^\/+/, '');
  if (!normalized.startsWith('uploads/') && !normalized.startsWith('api/')) {
    return '';
  }
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/i, '');
  return `${origin}/${normalized}`;
}

async function fetchPublicBrandSettings(): Promise<CachedBrandSettings | null> {
  if (inflightFetch) return inflightFetch;
  inflightFetch = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/settings/public`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const data = await res.json();
      const next: CachedBrandSettings = {
        logoUrl: resolveRemoteLogoUrl(data?.logo_url),
        siteName: String(data?.site_name || '').trim(),
      };
      memoryBrand = next;
      await AsyncStorage.setItem(BRAND_CACHE_KEY, JSON.stringify(next)).catch(() => {});
      listeners.forEach((cb) => cb(next));
      return next;
    } catch {
      return null;
    } finally {
      inflightFetch = null;
    }
  })();
  return inflightFetch;
}

export function useBrandLogo(): {
  logoSource: ImageSourcePropType;
  logoUri: string;
  siteName: string;
  onLogoError: () => void;
} {
  const [brand, setBrand] = useState<CachedBrandSettings>(
    () => memoryBrand || { logoUrl: '', siteName: '' }
  );
  const [failedUri, setFailedUri] = useState<string>('');

  useEffect(() => {
    let active = true;
    const onUpdate = (next: CachedBrandSettings) => {
      if (active) setBrand(next);
    };
    listeners.add(onUpdate);

    if (!memoryBrand) {
      AsyncStorage.getItem(BRAND_CACHE_KEY)
        .then((raw) => {
          if (!active || !raw) return;
          try {
            const parsed = JSON.parse(raw) as CachedBrandSettings;
            if (parsed && typeof parsed.logoUrl === 'string') {
              const sanitized: CachedBrandSettings = {
                logoUrl: resolveRemoteLogoUrl(parsed.logoUrl),
                siteName: String(parsed.siteName || '').trim(),
              };
              memoryBrand = sanitized;
              setBrand(sanitized);
            }
          } catch {
            // ignore corrupted cache
          }
        })
        .catch(() => {});
    }

    fetchPublicBrandSettings().catch(() => {});

    return () => {
      active = false;
      listeners.delete(onUpdate);
    };
  }, []);

  const canUseRemote =
    Boolean(brand.logoUrl) &&
    brand.logoUrl !== failedUri &&
    !failedLogoUrls.has(brand.logoUrl);

  const onLogoError = () => {
    if (!brand.logoUrl) return;
    failedLogoUrls.add(brand.logoUrl);
    setFailedUri(brand.logoUrl);
  };

  const logoSource: ImageSourcePropType = canUseRemote
    ? { uri: brand.logoUrl }
    : FALLBACK_LOGO;

  return {
    logoSource,
    logoUri: canUseRemote ? brand.logoUrl : '',
    siteName: brand.siteName || 'AAMS',
    onLogoError,
  };
}
