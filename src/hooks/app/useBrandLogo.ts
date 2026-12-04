import { useEffect, useState } from 'react';
import { ImageSourcePropType } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../../services/api/tokenAndBranchState';

const BRAND_CACHE_KEY = '@aams_public_brand_settings_v1';
const FALLBACK_LOGO = require('../../../assets/images/brand/logo.png');

interface CachedBrandSettings {
  logoUrl: string;
  siteName: string;
}

let memoryBrand: CachedBrandSettings | null = null;
let inflightFetch: Promise<CachedBrandSettings | null> | null = null;
const listeners = new Set<(val: CachedBrandSettings) => void>();

function resolveRemoteLogoUrl(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/i, '');
  return trimmed.startsWith('/') ? `${origin}${trimmed}` : `${origin}/${trimmed}`;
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
} {
  const [brand, setBrand] = useState<CachedBrandSettings>(
    () => memoryBrand || { logoUrl: '', siteName: '' }
  );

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
              memoryBrand = parsed;
              setBrand(parsed);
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

  const logoSource: ImageSourcePropType = brand.logoUrl
    ? { uri: brand.logoUrl }
    : FALLBACK_LOGO;

  return {
    logoSource,
    logoUri: brand.logoUrl,
    siteName: brand.siteName || 'AAMS',
  };
}
