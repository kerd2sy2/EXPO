import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile, WorkSession, TabType, Language } from '../../../types/delegate';
import { notificationService } from '../../../services/notifications/notifications';
import { syncShiftStartReminders } from './../services/reminder';
import { useDelegateLiveLocation } from './useDelegateLiveLocation';

interface UseMandobPortalEffectsParams {
  employee: EmployeeProfile;
  currentTab: TabType;
  setCurrentTab: React.Dispatch<React.SetStateAction<TabType>>;
  activeSession: WorkSession | null;
  historySessions: WorkSession[];
  loadingHistory: boolean;
  setLoadingHistory: React.Dispatch<React.SetStateAction<boolean>>;
  fetchHistory: (id: string, arg?: any) => Promise<void>;
  isTargetAchieved: boolean;
  isHomeDataReady: boolean;
  hasConfirmedMotorcycle: boolean;
  lang: Language;
  setShowHomeConfetti: React.Dispatch<React.SetStateAction<boolean>>;
  triggerConfetti: () => void;
  setUnreadNotifCount: React.Dispatch<React.SetStateAction<number>>;
}

export function useMandobPortalEffects({
  employee,
  currentTab,
  setCurrentTab,
  activeSession,
  historySessions,
  loadingHistory,
  setLoadingHistory,
  fetchHistory,
  isTargetAchieved,
  isHomeDataReady,
  hasConfirmedMotorcycle,
  lang,
  setShowHomeConfetti,
  triggerConfetti,
  setUnreadNotifCount,
}: UseMandobPortalEffectsParams) {
  useDelegateLiveLocation(employee?.id, activeSession?.id ? String(activeSession.id) : null);

  useEffect(() => {
    if (!employee || !isTargetAchieved || currentTab !== 'home' || !isHomeDataReady) {
      setShowHomeConfetti(false);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const now = new Date();
    const storageKey = `@aams_target_confetti_${employee.id}_${now.getFullYear()}-${now.getMonth() + 1}`;

    AsyncStorage.getItem(storageKey)
      .then((lastStr) => {
        if (cancelled) return;
        const lastTs = lastStr ? Number(lastStr) : 0;
        const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
        if (lastTs && Date.now() - lastTs < TWENTY_FOUR_HOURS) return;
        requestAnimationFrame(() => {
          timer = setTimeout(() => {
            if (cancelled) return;
            AsyncStorage.setItem(storageKey, String(Date.now())).catch(() => {});
            triggerConfetti();
          }, 400);
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [employee?.id, isTargetAchieved, currentTab, isHomeDataReady, setShowHomeConfetti, triggerConfetti]);

  useEffect(() => {
    if (!employee?.id) return;
    if (loadingHistory && historySessions.length === 0) {
      fetchHistory(employee.id).catch(() => setLoadingHistory(false));
    }
  }, [employee?.id, loadingHistory, historySessions.length, fetchHistory, setLoadingHistory]);

  useEffect(() => {
    if (!employee?.id) return;
    notificationService
      .getPersonalNotifications('mandob')
      .then((list) => {
        const unread = list.filter((n) => String(n.status || '').toLowerCase() === 'unread').length;
        setUnreadNotifCount(unread);
      })
      .catch(() => {});
  }, [employee?.id, currentTab, setUnreadNotifCount]);

  useEffect(() => {
    syncShiftStartReminders({ employeeId: employee?.id, activeSession, historySessions, lang });
  }, [employee?.id, activeSession, historySessions, lang]);

  useEffect(() => {
    if (currentTab === 'shift' && !hasConfirmedMotorcycle) {
      setCurrentTab('home');
    }
  }, [currentTab, hasConfirmedMotorcycle, setCurrentTab]);
}
