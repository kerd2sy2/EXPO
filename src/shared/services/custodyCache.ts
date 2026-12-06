import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CustodyDayData, CustodyLogItem } from './custodyApi';

// Module-level in-memory cache for 0ms instant re-entry into Custody
export const memoryDaysCache = new Map<string, CustodyDayData[]>();
export const memoryLogsCache = new Map<string, CustodyLogItem[]>();

export const clearCustodyCaches = async (): Promise<void> => {
  memoryDaysCache.clear();
  memoryLogsCache.clear();
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.includes('custody'));
    if (keys.length > 0) await AsyncStorage.multiRemove(keys);
  } catch {}
};
