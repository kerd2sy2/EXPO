import * as Clarity from '@microsoft/react-native-clarity';
import { Mixpanel } from 'mixpanel-react-native';
import { Platform, NativeModules } from 'react-native';

// Only invoke Clarity if the underlying native module is actually linked (not available in Expo Go)
const isClarityAvailable = Boolean(NativeModules?.Clarity);
const useNativeMixpanel = Boolean(NativeModules?.MixpanelReactNative);

const createMixpanelClient = (token: string): Mixpanel =>
  useNativeMixpanel ? new Mixpanel(token, true, true) : new Mixpanel(token, true, false);

const CLARITY_PROJECT_ID = 'yr4p5ky7t4';
const MIXPANEL_TOKEN = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN || '5f7b23548d1b';
// EU data residency endpoint for Mixpanel projects hosted in EU
const MIXPANEL_EU_SERVER_URL = 'https://api-eu.mixpanel.com';

let isClarityInitialized = false;
let isMixpanelInitializing = false;
let mixpanelInstance: Mixpanel | null = null;

const BLOCKED_PII_KEYS = new Set([
  'name',
  'full_name',
  'national_id',
  'iqama',
  'phone',
  'mobile',
  'email',
  'iban',
  'bank_account',
  'password',
  'token',
  'access_token',
  'refresh_token',
  'authorization',
  'secret',
  'otp',
]);

const sanitizeAnalyticsProps = (props?: Record<string, any>): Record<string, any> => {
  const safe: Record<string, any> = {};
  if (!props) return safe;
  Object.entries(props).forEach(([key, val]) => {
    if (val !== undefined && val !== null && !BLOCKED_PII_KEYS.has(key.toLowerCase())) {
      safe[key] = val;
    }
  });
  return safe;
};

export const analytics = {
  /**
   * Initialize Analytics (Microsoft Clarity & Mixpanel EU)
   */
  init: async () => {
    // 1. Initialize Microsoft Clarity
    if (!isClarityInitialized && isClarityAvailable) {
      try {
        Clarity.initialize(CLARITY_PROJECT_ID, {
          logLevel: __DEV__ ? Clarity.LogLevel.Verbose : Clarity.LogLevel.None,
        });
        isClarityInitialized = true;
        console.log(`[Analytics] Microsoft Clarity initialized successfully (Project ID: ${CLARITY_PROJECT_ID})`);
      } catch (err) {
        console.warn('[Analytics] Microsoft Clarity initialization notice:', err);
      }
    }

    // 2. Initialize Mixpanel with EU Server Endpoint
    if (!mixpanelInstance && !isMixpanelInitializing && MIXPANEL_TOKEN && MIXPANEL_TOKEN !== 'YOUR_MIXPANEL_TOKEN') {
      isMixpanelInitializing = true;
      try {
        const instance = createMixpanelClient(MIXPANEL_TOKEN);
        instance.setServerURL(MIXPANEL_EU_SERVER_URL);
        await instance.init(false, undefined, MIXPANEL_EU_SERVER_URL);
        mixpanelInstance = instance;

        // Track initial app launch event & flush immediately so Mixpanel dashboard connects
        mixpanelInstance.track('App Launched', {
          platform: Platform.OS,
          timestamp: new Date().toISOString(),
          app: 'AAMS',
        });
        mixpanelInstance.flush();
      } catch (mixErr) {
        console.warn('[Analytics] Mixpanel initialization notice:', mixErr);
      } finally {
        isMixpanelInitializing = false;
      }
    }
  },

  /**
   * Configure/Update Mixpanel Token dynamically
   */
  setMixpanelToken: async (token: string) => {
    if (!token || token === 'YOUR_MIXPANEL_TOKEN') return;
    try {
      mixpanelInstance = createMixpanelClient(token);
      mixpanelInstance.setServerURL(MIXPANEL_EU_SERVER_URL);
      await mixpanelInstance.init(false, undefined, MIXPANEL_EU_SERVER_URL);
      mixpanelInstance.flush();
    } catch (e) {
      console.warn('[Analytics] Mixpanel setToken notice:', e);
    }
  },

  /**
   * Identify current delegate user across Clarity & Mixpanel using opaque ID only (zero PII).
   */
  identify: (userId: string, tags?: Record<string, any>) => {
    try {
      const safeTags = sanitizeAnalyticsProps(tags);
      if (userId) {
        if (isClarityAvailable) Clarity.setCustomUserId(userId);
        if (mixpanelInstance) {
          mixpanelInstance.identify(userId);
          if (Object.keys(safeTags).length > 0) {
            mixpanelInstance.getPeople().set(safeTags);
          }
          mixpanelInstance.flush();
        }
      }
      if (isClarityAvailable && Object.keys(safeTags).length > 0) {
        Object.entries(safeTags).forEach(([key, val]) => {
          Clarity.setCustomTag(key, String(val));
        });
      }
    } catch (e) {
      if (__DEV__) console.warn('[Analytics] Clarity/Mixpanel identify notice:', e);
    }
  },

  /**
   * Track custom actions and events across Clarity & Mixpanel (zero PII)
   */
  trackEvent: (eventName: string, properties?: Record<string, any>) => {
    try {
      const safeProperties = sanitizeAnalyticsProps(properties);
      const hasSafeProps = Object.keys(safeProperties).length > 0;
      if (isClarityAvailable) {
        Clarity.setCustomTag('last_event', eventName);
        if (hasSafeProps) {
          Object.entries(safeProperties).forEach(([k, v]) => {
            Clarity.setCustomTag(`${eventName}_${k}`, String(v));
          });
        }
      }
      if (mixpanelInstance) {
        mixpanelInstance.track(eventName, hasSafeProps ? safeProperties : undefined);
      }
    } catch (e) {
      if (__DEV__) console.warn('[Analytics] Clarity/Mixpanel track event notice:', e);
    }
  },

  /**
   * Time an event to measure duration (e.g., shift duration, plate scan time)
   */
  timeEvent: (eventName: string) => {
    try {
      if (mixpanelInstance) {
        mixpanelInstance.timeEvent(eventName);
      }
    } catch (e) {
      console.warn('[Analytics] Mixpanel timeEvent notice:', e);
    }
  },

  /**
   * Set active screen name for heatmaps and navigation funnel analysis
   */
  setScreen: (screenName: string) => {
    try {
      if (isClarityAvailable) Clarity.setCurrentScreenName(screenName);
      if (mixpanelInstance) {
        mixpanelInstance.track('Screen View', { screen_name: screenName });
      }
    } catch (e) {
      console.warn('[Analytics] Clarity/Mixpanel set screen notice:', e);
    }
  },

  /**
   * Force flush queued events to servers
   */
  flush: () => {
    try {
      if (mixpanelInstance) {
        mixpanelInstance.flush();
      }
    } catch (e) {
      console.warn('[Analytics] Mixpanel flush notice:', e);
    }
  },

  /**
   * Reset state upon user logout
   */
  reset: () => {
    try {
      if (mixpanelInstance) {
        mixpanelInstance.reset();
      }
    } catch (e) {
      console.warn('[Analytics] Mixpanel reset notice:', e);
    }
  },
};

