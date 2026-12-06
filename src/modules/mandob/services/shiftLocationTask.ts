import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { enqueueRoutePoint } from './locationRouteQueue';

export const SHIFT_LOCATION_TASK = 'AAMS_SHIFT_FOREGROUND_LOCATION_TASK';

/**
 * Top-level TaskManager definition for active-shift Foreground Service location tracking.
 * Feeds every valid GPS point into the offline-safe batch queue (zero lost points on poor signal)
 * without requiring ACCESS_BACKGROUND_LOCATION (100% Google Play compliant).
 */
if (Platform.OS !== 'web') {
  try {
    if (!TaskManager.isTaskDefined(SHIFT_LOCATION_TASK)) {
      TaskManager.defineTask(SHIFT_LOCATION_TASK, async ({ data, error }) => {
        if (error || !data) return;
        try {
          const payload = data as { locations?: Location.LocationObject[] };
          const locs = payload.locations || [];
          for (const loc of locs) {
            await enqueueRoutePoint(loc, false);
          }
        } catch {
          // Never throw inside a background task
        }
      });
    }
  } catch {
    // Safe guard in unsupported environments
  }
}

export async function startShiftBackgroundLocation(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const servicesOn = await Location.hasServicesEnabledAsync();
    if (!servicesOn) return false;

    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return false;

    const started = await Location.hasStartedLocationUpdatesAsync(SHIFT_LOCATION_TASK).catch(() => false);
    if (started) return true;

    await Location.startLocationUpdatesAsync(SHIFT_LOCATION_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 20_000,
      distanceInterval: 25,
      deferredUpdatesInterval: 30_000,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'وردية العمل نشطة',
        notificationBody: 'جاري تسجيل خط السير وموقعك المباشر أثناء الوردية',
        notificationColor: '#e15200',
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopShiftBackgroundLocation(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(SHIFT_LOCATION_TASK).catch(() => false);
    if (started) {
      await Location.stopLocationUpdatesAsync(SHIFT_LOCATION_TASK);
    }
  } catch {}
}
