import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@aams_in_app_review_v1';
const REQUIRED_APP_OPENS = 5;
const PROMPT_DELAY_MS = 3500;

interface StoreReviewState {
  openCount: number;
  prompted: boolean;
  promptedAt?: number;
}

type StoreReviewModule = typeof import('expo-store-review');

let hasTrackedThisLaunch = false;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

function getStoreReviewModule(): StoreReviewModule | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-store-review') as StoreReviewModule;
  } catch {
    return null;
  }
}

async function readState(): Promise<StoreReviewState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return { openCount: 0, prompted: false };
    const parsed = JSON.parse(raw) as Partial<StoreReviewState>;
    return {
      openCount: typeof parsed.openCount === 'number' ? parsed.openCount : 0,
      prompted: Boolean(parsed.prompted),
      promptedAt: typeof parsed.promptedAt === 'number' ? parsed.promptedAt : undefined,
    };
  } catch {
    return { openCount: 0, prompted: false };
  }
}

async function writeState(state: StoreReviewState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-blocking persistence
  }
}

/**
 * Tracks authenticated app launches and triggers the native Google Play / App Store
 * in-app review sheet after REQUIRED_APP_OPENS (5) launches.
 * Once triggered, persists `prompted: true` so the review prompt is never shown again.
 */
export async function trackAppOpenAndMaybePromptReview(): Promise<void> {
  if (hasTrackedThisLaunch) return;
  hasTrackedThisLaunch = true;

  try {
    const state = await readState();
    if (state.prompted) return;

    const nextCount = Math.min(REQUIRED_APP_OPENS, state.openCount + 1);
    await writeState({ ...state, openCount: nextCount });

    if (nextCount < REQUIRED_APP_OPENS) return;

    const StoreReview = getStoreReviewModule();
    if (!StoreReview) return;

    const available = await StoreReview.isAvailableAsync();
    if (!available) return;

    if (pendingTimer) clearTimeout(pendingTimer);
    pendingTimer = setTimeout(async () => {
      pendingTimer = null;
      try {
        await StoreReview.requestReview();
        await writeState({
          openCount: nextCount,
          prompted: true,
          promptedAt: Date.now(),
        });
      } catch {
        // Silent failure: never disrupt UX if Play Services / StoreKit declines
      }
    }, PROMPT_DELAY_MS);
  } catch {
    // Silent failure
  }
}
