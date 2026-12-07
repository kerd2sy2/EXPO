import AsyncStorage from '@react-native-async-storage/async-storage';
import type * as Location from 'expo-location';
import { sendLocationBatchApi, updateMyLocationApi } from '../../../services/api';
import type { LocationBatchPoint } from '../../../services/api/deviceAndUserApi';

const ROUTE_QUEUE_KEY = '@aams_shift_route_queue_v1';
const ACTIVE_SESSION_KEY = '@aams_shift_route_session_v1';
const FLUSH_INTERVAL_MS = 30_000;
const HEARTBEAT_INTERVAL_MS = 30_000;
const FLUSH_BATCH_SIZE = 10;
const MAX_QUEUED_POINTS = 500;
const MIN_MOVE_METERS = 15;
const MAX_ACCURACY_METERS = 40;

let lastFlushAt = 0;
let lastHeartbeatAt = 0;
let isFlushing = false;

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function setActiveRouteSessionId(sessionId: string | null): Promise<void> {
  try {
    if (sessionId) {
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
    } else {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    }
  } catch {}
}

async function readQueue(): Promise<LocationBatchPoint[]> {
  try {
    const raw = await AsyncStorage.getItem(ROUTE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeQueue(points: LocationBatchPoint[]): Promise<void> {
  try {
    const trimmed = points.length > MAX_QUEUED_POINTS ? points.slice(-MAX_QUEUED_POINTS) : points;
    await AsyncStorage.setItem(ROUTE_QUEUE_KEY, JSON.stringify(trimmed));
  } catch {}
}

export async function flushRouteQueue(force = false): Promise<void> {
  if (isFlushing) return;
  const now = Date.now();
  if (!force && now - lastFlushAt < FLUSH_INTERVAL_MS) return;

  isFlushing = true;
  try {
    const queue = await readQueue();
    if (queue.length === 0) return;

    const sessionId = (await AsyncStorage.getItem(ACTIVE_SESSION_KEY).catch(() => '')) || '';
    const batch = queue.slice(0, 100);
    await sendLocationBatchApi(sessionId, batch);

    const remaining = queue.slice(batch.length);
    await writeQueue(remaining);
    lastFlushAt = Date.now();
  } catch {
    // Keep points safely in AsyncStorage for automatic retry when internet returns
  } finally {
    isFlushing = false;
  }
}

export async function sendLiveLocationHeartbeat(loc: Location.LocationObject): Promise<boolean> {
  const { latitude, longitude, speed } = loc.coords || {};
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    (latitude === 0 && longitude === 0)
  ) {
    return false;
  }
  try {
    await updateMyLocationApi(
      latitude,
      longitude,
      typeof speed === 'number' && speed >= 0 ? speed : null,
      null,
      false,
      Boolean((loc as any)?.mocked)
    );
    lastHeartbeatAt = Date.now();
    return true;
  } catch {
    return false;
  }
}

export async function enqueueRoutePoint(
  loc: Location.LocationObject,
  forceFlush = false
): Promise<void> {
  try {
    const { latitude, longitude, speed, accuracy } = loc.coords || {};
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      (latitude === 0 && longitude === 0)
    ) {
      return;
    }
    if (!forceFlush && typeof accuracy === 'number' && accuracy > MAX_ACCURACY_METERS) {
      return;
    }

    const queue = await readQueue();
    const prev = queue[queue.length - 1];
    if (!forceFlush && prev) {
      const moved = haversineMeters(prev.lat, prev.lng, latitude, longitude);
      if (moved < MIN_MOVE_METERS) {
        // Stationary heartbeat every 30s so live status & reconnect reflect promptly without polluting route points
        if (Date.now() - lastHeartbeatAt >= HEARTBEAT_INTERVAL_MS) {
          await sendLiveLocationHeartbeat(loc);
          await flushRouteQueue(false);
        }
        return;
      }
    }

    const point: LocationBatchPoint = {
      lat: latitude,
      lng: longitude,
      ts: Math.floor((loc.timestamp || Date.now()) / 1000),
      speed: typeof speed === 'number' && speed >= 0 ? speed : undefined,
      acc: typeof accuracy === 'number' && accuracy > 0 ? Math.round(accuracy) : undefined,
      is_mock: Boolean((loc as any)?.mocked),
    };

    queue.push(point);
    await writeQueue(queue);

    if (forceFlush || queue.length >= FLUSH_BATCH_SIZE || Date.now() - lastFlushAt >= FLUSH_INTERVAL_MS) {
      await flushRouteQueue(forceFlush || queue.length >= FLUSH_BATCH_SIZE);
    }
  } catch {
    // Never throw inside location pipeline
  }
}
