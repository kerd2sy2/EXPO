import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Updates from 'expo-updates';
import { UpdateModalState } from '../../components/modals/common/AppUpdate';
import { Language } from '../../types/delegate';
import {
  checkAndStartPlayStoreUpdate,
  checkServerMinVersion,
  openPlayStorePage,
} from '../../services/core/playStoreUpdate';
import { logDebugError } from '../../services/core/errorLogger';

let globalAutoCheckInFlight = false;
let globalLastAutoCheckAt = 0;
let emergencyLaunchLogged = false;
const AUTO_CHECK_COOLDOWN_MS = 60_000;

export function useAppUpdates(isRTL: boolean = true, lang?: Language, enableAutoCheck: boolean = true) {
  const effectiveLang: Language = lang || (isRTL ? 'ar' : 'en');
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [updateState, setUpdateState] = useState<UpdateModalState>('CHECKING');
  const [updateError, setUpdateError] = useState<string>('');
  const [storeTitle, setStoreTitle] = useState<string>('');
  const [storeButtonText, setStoreButtonText] = useState<string>('');
  const storeUrlRef = useRef<string | undefined>(undefined);

  // Detect SDK 58 expo-updates automatic emergency rollback and report silently
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled || emergencyLaunchLogged) return;
    if (Updates.isEmergencyLaunch) {
      emergencyLaunchLogged = true;
      logDebugError(
        'OTA_UPDATES',
        Updates.emergencyLaunchReason || 'App recovered via expo-updates automatic rollback',
        undefined,
        { updateId: Updates.updateId || 'embedded', runtimeVersion: Updates.runtimeVersion || '' }
      ).catch(() => {});
    }
  }, []);

  const handleCheckForUpdates = useCallback(async (interactive = false) => {
    if (!interactive) {
      const now = Date.now();
      if (globalAutoCheckInFlight || now - globalLastAutoCheckAt < AUTO_CHECK_COOLDOWN_MS) {
        return;
      }
      globalAutoCheckInFlight = true;
      globalLastAutoCheckAt = now;
    }

    try {
      if (interactive) {
        setUpdateError('');
        setUpdateState('CHECKING');
        setUpdateModalVisible(true);
      }

      // 0. Server-driven mandatory version check (works reliably over 4G/5G Mobile Data & Wi-Fi)
      try {
        const serverCheck = await checkServerMinVersion(effectiveLang);
        if (serverCheck.forceUpdateRequired) {
          storeUrlRef.current = serverCheck.storeUrl;
          const nativeRes = await checkAndStartPlayStoreUpdate().catch(() => ({
            checked: false,
            updateAvailable: false,
            started: false,
          }));
          if (nativeRes.started) {
            setUpdateModalVisible(false);
            return;
          }
          setStoreTitle(serverCheck.title || '');
          setStoreButtonText(serverCheck.buttonText || '');
          setUpdateError(
            serverCheck.message || (isRTL ? serverCheck.messageAr || '' : serverCheck.messageEn || '')
          );
          setUpdateState('STORE_REQUIRED');
          setUpdateModalVisible(true);
          return;
        }
      } catch {
        // Fall through to standard checks
      }

      // 1. Check Google Play Store native In-App Update (IMMEDIATE mode) on Android
      try {
        const storeResult = await checkAndStartPlayStoreUpdate();
        if (storeResult.updateAvailable && storeResult.started) {
          setUpdateModalVisible(false);
          return;
        }
      } catch {
        // Fall through to OTA check
      }

      // 2. Fallback to Expo OTA Updates (JS bundle updates)
      if (__DEV__ || !Updates.isEnabled) {
        if (interactive) {
          setUpdateState('UP_TO_DATE');
          setUpdateModalVisible(true);
        }
        return;
      }

      try {
        const check = await Updates.checkForUpdateAsync().catch((e) => {
          console.log('[useAppUpdates] checkForUpdateAsync safe catch:', e);
          return { isAvailable: false } as Updates.UpdateCheckResult;
        });

        if (check && check.isAvailable) {
          if (interactive) {
            setUpdateState('DOWNLOADING');
            setUpdateModalVisible(true);
          }
          try {
            await Updates.fetchUpdateAsync();
          } catch (firstErr) {
            console.log('[useAppUpdates] First fetchUpdateAsync failed, retrying once:', firstErr);
            await new Promise((resolve) => setTimeout(resolve, 1200));
            await Updates.fetchUpdateAsync();
          }
          setUpdateState('READY');
          setUpdateModalVisible(true);
        } else if (interactive) {
          setUpdateState('UP_TO_DATE');
          setUpdateModalVisible(true);
        }
      } catch (err: any) {
        console.log('[useAppUpdates] Update check error:', err);
        if (interactive) {
          setUpdateState('ERROR');
          setUpdateError(
            isRTL
              ? 'تعذر تحميل التحديث بسبب بطء أو انقطاع مؤقت في الاتصال، يرجى المحاولة مرة أخرى.'
              : 'Could not download the update due to a temporary connection issue. Please try again.'
          );
          setUpdateModalVisible(true);
        }
      }
    } finally {
      if (!interactive) {
        globalAutoCheckInFlight = false;
      }
    }
  }, [effectiveLang, isRTL]);

  const handleApplyUpdate = useCallback(async () => {
    if (updateState === 'STORE_REQUIRED') {
      await openPlayStorePage(storeUrlRef.current);
      return;
    }
    try {
      await Updates.reloadAsync();
    } catch (e) {
      console.log('[useAppUpdates] Update reload error:', e);
      setUpdateModalVisible(false);
    }
  }, [updateState]);

  useEffect(() => {
    if (!enableAutoCheck) return;

    void handleCheckForUpdates(false);

    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void handleCheckForUpdates(false);
      }
    });

    return () => {
      sub.remove();
    };
  }, [enableAutoCheck, handleCheckForUpdates]);

  return {
    updateModalVisible,
    setUpdateModalVisible,
    updateState,
    updateError,
    storeTitle,
    storeButtonText,
    handleCheckForUpdates,
    handleApplyUpdate,
  };
}
