import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export interface SecureStorageOptions {
  requireAuthentication?: boolean;
  requireConfirmation?: boolean;
  authenticationPrompt?: string;
}

let SecureStore: any = null;
try {
  SecureStore = require('expo-secure-store');
} catch {
  // Only web may fall back to AsyncStorage; native platforms fail closed.
}

const isWeb = Platform.OS === 'web';

export const secureStorage = {
  setItem: async (key: string, value: string, options?: SecureStorageOptions): Promise<void> => {
    if (isWeb) {
      await AsyncStorage.setItem(key, value);
      return;
    }
    if (!SecureStore || typeof SecureStore.setItemAsync !== 'function') {
      throw new Error('SecureStore is unavailable on native platform');
    }
    const storeOpts = options?.requireAuthentication
      ? {
          requireAuthentication: true,
          ...(typeof options.requireConfirmation === 'boolean'
            ? { requireConfirmation: options.requireConfirmation }
            : {}),
          authenticationPrompt: options.authenticationPrompt || 'Authenticate to access credentials',
        }
      : undefined;
    try {
      await SecureStore.setItemAsync(key, value, storeOpts);
    } catch (e) {
      // If hardware auth option fails on a device without biometrics enrolled, retry standard Keychain/Keystore
      if (storeOpts) {
        await SecureStore.setItemAsync(key, value);
      } else {
        throw e;
      }
    }
    // Always purge any legacy plaintext copy in AsyncStorage
    await AsyncStorage.removeItem(key).catch(() => {});
  },

  getItem: async (key: string, options?: SecureStorageOptions): Promise<string | null> => {
    if (isWeb) {
      return AsyncStorage.getItem(key);
    }
    if (!SecureStore || typeof SecureStore.getItemAsync !== 'function') {
      return null;
    }
    const storeOpts = options?.requireAuthentication
      ? {
          requireAuthentication: true,
          ...(typeof options.requireConfirmation === 'boolean'
            ? { requireConfirmation: options.requireConfirmation }
            : {}),
          authenticationPrompt: options.authenticationPrompt || 'Authenticate to access credentials',
        }
      : undefined;
    try {
      const val = await SecureStore.getItemAsync(key, storeOpts);
      return val ?? null;
    } catch {
      return null;
    }
  },

  removeItem: async (key: string): Promise<void> => {
    if (!isWeb && SecureStore && typeof SecureStore.deleteItemAsync === 'function') {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch (e) {
        if (__DEV__) {
          console.warn('[SecureStorage] SecureStore deleteItem failed:', e);
        }
      }
    }
    await AsyncStorage.removeItem(key).catch(() => {});
  },
};
