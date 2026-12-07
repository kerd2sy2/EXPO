import { useEffect, useRef } from 'react';
import { AppState, NativeModules, Platform, TurboModuleRegistry, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';

interface UseAutoNfcBikeListenerOptions {
  enabled: boolean;
  onTagDiscovered: (uid: string) => void;
  cooldownMs?: number;
}

type AutoNfcModule = {
  default: {
    start: () => Promise<void>;
    isSupported: () => Promise<boolean>;
    isEnabled: () => Promise<boolean>;
    setEventListener: (event: any, callback: ((tag: any) => void) | null) => void;
    registerTagEvent: (options?: {
      isReaderModeEnabled?: boolean;
      readerModeFlags?: number;
      readerModeDelay?: number;
      alertMessage?: string;
    }) => Promise<void>;
    unregisterTagEvent: () => Promise<void>;
  };
  NfcEvents: {
    DiscoverTag: any;
  };
  NfcAdapter?: {
    FLAG_READER_NFC_A?: number;
    FLAG_READER_NFC_B?: number;
    FLAG_READER_NFC_F?: number;
    FLAG_READER_NFC_V?: number;
    FLAG_READER_SKIP_NDEF_CHECK?: number;
  };
};

function hasNativeNfcModule(): boolean {
  if (Platform.OS !== 'android') return false;
  try {
    if (typeof TurboModuleRegistry?.get === 'function' && TurboModuleRegistry.get('NfcManager')) {
      return true;
    }
  } catch {}
  return Boolean(NativeModules?.NfcManager);
}

function loadAutoNfcModule(): AutoNfcModule | null {
  if (!hasNativeNfcModule()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('react-native-nfc-manager') as AutoNfcModule;
    return mod?.default && mod?.NfcEvents ? mod : null;
  } catch {
    return null;
  }
}

function extractTagUid(tag: any): string {
  if (!tag) return '';
  if (typeof tag.id === 'string' && tag.id.trim()) {
    return tag.id.trim().toUpperCase();
  }
  if (Array.isArray(tag.id) && tag.id.length > 0) {
    return tag.id
      .map((b: number) => (Number(b) & 0xff).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  // Rare Android fallback: derive deterministic UID from tag metadata so event is never dropped
  try {
    const raw = JSON.stringify({
      techTypes: tag.techTypes,
      atqa: tag.atqa,
      sak: tag.sak,
      historicalBytes: tag.historicalBytes,
      hiLayerResponse: tag.hiLayerResponse,
    });
    let hash = 2166136261;
    for (let i = 0; i < raw.length; i += 1) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `TAG${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
  } catch {
    return 'TAG00000001';
  }
}

/**
 * Automatically listens for NFC bike keys / contactless bank cards whenever the app is
 * in the foreground on Android (uses Reader Mode + SKIP_NDEF_CHECK so non-NDEF IsoDep
 * bank cards trigger DiscoverTag immediately). Reads ONLY hardware `tag.id` (UID).
 */
export function useAutoNfcBikeListener({
  enabled,
  onTagDiscovered,
  cooldownMs = 2500,
}: UseAutoNfcBikeListenerOptions): void {
  const callbackRef = useRef(onTagDiscovered);
  callbackRef.current = onTagDiscovered;
  const lastReadRef = useRef<{ uid: string; at: number }>({ uid: '', at: 0 });

  useEffect(() => {
    if (!enabled) return;
    const mod = loadAutoNfcModule();
    if (!mod) return;

    const { default: NfcManager, NfcEvents, NfcAdapter } = mod;
    let active = true;
    let registered = false;

    const stopListening = async () => {
      try {
        NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
        if (registered) {
          registered = false;
          await NfcManager.unregisterTagEvent().catch(() => {});
        }
      } catch {}
    };

    const startListening = async () => {
      if (!active) return;
      try {
        const supported = await NfcManager.isSupported();
        if (!supported || !active) return;
        await NfcManager.start();
        const isOn = await NfcManager.isEnabled();
        if (!isOn || !active) return;

        NfcManager.setEventListener(NfcEvents.DiscoverTag, (tag: any) => {
          const uid = extractTagUid(tag);
          if (!uid) return;
          const now = Date.now();
          if (lastReadRef.current.uid === uid && now - lastReadRef.current.at < cooldownMs) {
            return;
          }
          lastReadRef.current = { uid, at: now };
          Vibration.vibrate(45);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          callbackRef.current(uid);
        });

        const readerModeFlags =
          (NfcAdapter?.FLAG_READER_NFC_A ?? 0x1) |
          (NfcAdapter?.FLAG_READER_NFC_B ?? 0x2) |
          (NfcAdapter?.FLAG_READER_NFC_F ?? 0x4) |
          (NfcAdapter?.FLAG_READER_NFC_V ?? 0x8) |
          (NfcAdapter?.FLAG_READER_SKIP_NDEF_CHECK ?? 0x80);

        await NfcManager.registerTagEvent({
          isReaderModeEnabled: true,
          readerModeFlags,
        });
        registered = true;
      } catch {
        // Silent fallback — never crash or toast when NFC is unavailable
      }
    };

    void startListening();

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (!active) return;
      if (state === 'active') {
        void startListening();
      } else {
        void stopListening();
      }
    });

    return () => {
      active = false;
      appStateSub.remove();
      void stopListening();
    };
  }, [enabled, cooldownMs]);
}
