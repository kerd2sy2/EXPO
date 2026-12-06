import React, { useEffect } from 'react';
import { I18nManager, View } from 'react-native';
import { reloadAppAsync } from 'expo';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ErrorBoundary } from '../components/error-boundaries/ErrorBoundary';
import { AutoUpdateOverlay } from '../components/modals/common/AutoUpdateOverlay';
import { analytics } from '../services/core/analytics';
import '../modules/mandob/services/shiftLocationTask';

// Prevent native Android OS RTL from double-flipping manual isRTL layout styles
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);
I18nManager.swapLeftAndRightInRTL(false);

const RTL_RELOAD_GUARD_KEY = '@aams_rtl_reloaded_v1';

let ObserveRoot = { wrap: (comp: any) => comp };
try {
  const obs = require('expo-observe');
  if (obs.ObserveRoot) ObserveRoot = obs.ObserveRoot;
  if (obs.Observe?.configure) {
    obs.Observe.configure({
      integrations: {
        'expo-router': true,
      },
    });
  }
} catch {
  // ExpoAppMetrics native module is absent in Expo Go - safe fallback
}

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootLayout() {
  useEffect(() => {
    if (I18nManager.isRTL) {
      AsyncStorage.getItem(RTL_RELOAD_GUARD_KEY)
        .then(async (alreadyReloaded) => {
          if (!alreadyReloaded) {
            await AsyncStorage.setItem(RTL_RELOAD_GUARD_KEY, '1');
            await reloadAppAsync();
          }
        })
        .catch(() => {});
    } else {
      AsyncStorage.removeItem(RTL_RELOAD_GUARD_KEY).catch(() => {});
    }

    SplashScreen.hideAsync().catch(() => {});
    analytics.init().catch((err) => console.warn('[RootLayout] Analytics init notice:', err));
  }, []);

  return (
    <ErrorBoundary>
      <View style={{ flex: 1, direction: 'ltr' }}>
        <Stack id={undefined} screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
        <AutoUpdateOverlay />
      </View>
    </ErrorBoundary>
  );
}

export default ObserveRoot.wrap(RootLayout);

