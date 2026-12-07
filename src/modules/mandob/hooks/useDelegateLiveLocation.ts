import { useEffect, useState } from 'react';
import { AppState, DeviceEventEmitter, Platform } from 'react-native';
import * as Location from 'expo-location';
import {
  enqueueRoutePoint,
  flushRouteQueue,
  sendLiveLocationHeartbeat,
  setActiveRouteSessionId,
} from '../services/locationRouteQueue';
import {
  startShiftBackgroundLocation,
  stopShiftBackgroundLocation,
} from '../services/shiftLocationTask';

/**
 * Full shift route & live location hook:
 * - On shift start: saves active sessionId, sends immediate GPS fix, starts FGS tracking
 *   with offline batch queue (flushes every 45s or 10 points to NoSQL).
 * - On shift end: flushes remaining offline route points, clears sessionId, and stops FGS.
 */
export function useDelegateLiveLocation(
  employeeId?: string | null,
  activeSessionId?: string | null
) {
  const isShiftActive = Boolean(activeSessionId);
  const [permVersion, setPermVersion] = useState(0);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_LOCATION_PERMISSION_GRANTED', () => {
      setPermVersion((v) => v + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!employeeId || Platform.OS === 'web') {
      void flushRouteQueue(true);
      void setActiveRouteSessionId(null);
      void stopShiftBackgroundLocation();
      return;
    }

    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let appStateSub: { remove: () => void } | null = null;
    let pingInFlight = false;

    const sendFreshLivePing = async () => {
      if (cancelled || pingInFlight) return;
      pingInFlight = true;
      try {
        const servicesOn = await Location.hasServicesEnabledAsync().catch(() => false);
        if (!servicesOn || cancelled) return;
        const perm = await Location.getForegroundPermissionsAsync().catch(() => null);
        if (!perm || perm.status !== 'granted' || cancelled) return;

        // Fresh GPS fix only (never stale cached fix) so turned-off GPS stays disconnected
        const fresh = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }).catch(() => null);
        if (!fresh || cancelled) return;

        await sendLiveLocationHeartbeat(fresh);
        await flushRouteQueue(true);
        // Re-ensure FGS task is running in case GPS had been toggled off then back on
        void startShiftBackgroundLocation();
      } catch {
        // Keep silent while offline — next tick will retry automatically
      } finally {
        pingInFlight = false;
      }
    };

    const run = async () => {
      try {
        if (!isShiftActive) {
          await flushRouteQueue(true);
          await setActiveRouteSessionId(null);
          await stopShiftBackgroundLocation();

          const servicesOn = await Location.hasServicesEnabledAsync().catch(() => false);
          if (!servicesOn || cancelled) return;
          const perm = await Location.getForegroundPermissionsAsync();
          if (cancelled || perm.status !== 'granted') return;
          const current = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }).catch(() => null);
          if (current && !cancelled) await enqueueRoutePoint(current, true);
          return;
        }

        await setActiveRouteSessionId(activeSessionId || null);

        const perm = await Location.getForegroundPermissionsAsync();
        if (cancelled || perm.status !== 'granted') return;

        // 1. Immediate fresh GPS fix right when shift starts
        await sendFreshLivePing();
        if (cancelled) return;

        // 2. Start Google Play-compliant Foreground Service
        const fgsStarted = await startShiftBackgroundLocation();

        // 3. Foreground watch fallback if FGS could not start
        if (!fgsStarted && !cancelled) {
          subscription = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 20_000,
              distanceInterval: 0,
            },
            (loc) => {
              void enqueueRoutePoint(loc, false);
            }
          );
        }

        // 4. Periodic 30s live heartbeat + instant recovery when app returns to foreground
        if (!cancelled) {
          heartbeatTimer = setInterval(() => {
            void sendFreshLivePing();
          }, 30_000);

          appStateSub = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
              void sendFreshLivePing();
            }
          });
        }
      } catch {
        // Never crash the portal if location services are disabled
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      appStateSub?.remove();
      subscription?.remove();
    };
  }, [employeeId, activeSessionId, isShiftActive, permVersion]);
}
