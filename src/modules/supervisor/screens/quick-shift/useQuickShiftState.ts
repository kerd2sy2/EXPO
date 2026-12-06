import { useState, useMemo, useEffect } from 'react';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { targetApi } from '../../services/targetApi';
import { IdentifierPerformance } from '../../types/target';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';
import { extractKeySortValue } from '../employees/Employees';
import { DeliveryPlatformKey, NormalizedIdentifier, normalizeAndFilterIdentifiers } from '../../modals/edit-employee/helpers';
import { SelectedPlatformItem } from './QuickShiftBikeAndAppsCard';

interface UseQuickShiftStateParams {
  delegates: DelegateWithStatus[];
  workingDelegates: DelegateWithStatus[];
  vehicles: VehicleItem[];
}

export function useQuickShiftState({ delegates, workingDelegates, vehicles }: UseQuickShiftStateParams) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<DelegateWithStatus | null>(null);
  const [workingAction, setWorkingAction] = useState<'end' | 'swap'>('end');
  const [bikeNum, setBikeNum] = useState('');
  const [bikePickerOpen, setBikePickerOpen] = useState(false);
  const [bikeSearch, setBikeSearch] = useState('');
  const [kmValue, setKmValue] = useState('');
  const [lastKnownKm, setLastKnownKm] = useState<number | null>(null);
  const [loadingKm, setLoadingKm] = useState(false);
  const [selectedApps, setSelectedApps] = useState<SelectedPlatformItem[]>([]);
  const [ordersValue, setOrdersValue] = useState('');
  const [fuelValue, setFuelValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [allIdentifiers, setAllIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [loadingIds, setLoadingIds] = useState(false);
  const [idPickerApp, setIdPickerApp] = useState<DeliveryPlatformKey | null>(null);
  const [idSearch, setIdSearch] = useState('');
  const [manualId, setManualId] = useState('');
  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);

  useEffect(() => {
    let mounted = true;
    setLoadingIds(true);
    targetApi
      .listIdentifiers()
      .then((list) => {
        if (mounted && Array.isArray(list)) setAllIdentifiers(list);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingIds(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const digits = toEnglishDigits(bikeSearch).replace(/\D/g, '');
    if (!bikePickerOpen || digits.length < 3) {
      setRemoteVehicles([]);
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      operationsApi.searchVehiclesByPlate(digits).then((list) => {
        if (active) setRemoteVehicles(list);
      });
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [bikePickerOpen, bikeSearch]);

  const allNormalizedIds = useMemo(
    () => normalizeAndFilterIdentifiers(allIdentifiers, 'ALL', '', delegates),
    [allIdentifiers, delegates]
  );

  const identifierByKey = useMemo(() => {
    const map = new Map<string, NormalizedIdentifier>();
    allNormalizedIds.forEach((item) => {
      if (item.code) {
        map.set(`${item.appKey}:${item.code}`, item);
        if (!map.has(item.code)) map.set(item.code, item);
      }
    });
    return map;
  }, [allNormalizedIds]);

  const pickerFilteredIds = useMemo(
    () =>
      idPickerApp
        ? normalizeAndFilterIdentifiers(allIdentifiers, idPickerApp, idSearch, delegates)
        : [],
    [allIdentifiers, idPickerApp, idSearch, delegates]
  );

  const workingMap = useMemo(() => {
    const m = new Map<string, DelegateWithStatus>();
    workingDelegates.forEach((w) => m.set(String(w.id), w));
    return m;
  }, [workingDelegates]);

  const filteredDelegates = useMemo(() => {
    const q = search.trim();
    const list = q
      ? delegates.filter((d) =>
          matchesArabicSearch(q, d.name, d.key_number, d.active_motorcycle || d.motorcycle_number, d.application_id)
        )
      : delegates;
    return [...list].sort((a, b) => {
      const keyA = extractKeySortValue(a.key_number);
      const keyB = extractKeySortValue(b.key_number);
      if (keyA !== keyB) return keyA - keyB;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
  }, [delegates, search]);

  const filteredVehicles = useMemo(() => {
    const digits = toEnglishDigits(bikeSearch).replace(/\D/g, '');
    if (digits.length < 3) return [];
    const seen = new Set<string>();
    const merged: VehicleItem[] = [];
    for (const v of [...vehicles, ...remoteVehicles]) {
      if (!v.plate_number?.trim()) continue;
      if (!toEnglishDigits(v.plate_number).replace(/\D/g, '').includes(digits)) continue;
      const key = v.id || v.plate_number.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(v);
    }
    return merged.slice(0, 40);
  }, [vehicles, remoteVehicles, bikeSearch]);

  return {
    search, setSearch, selected, setSelected, workingAction, setWorkingAction,
    bikeNum, setBikeNum, bikePickerOpen, setBikePickerOpen, bikeSearch, setBikeSearch,
    kmValue, setKmValue, lastKnownKm, setLastKnownKm, loadingKm, setLoadingKm,
    selectedApps, setSelectedApps, ordersValue, setOrdersValue, fuelValue, setFuelValue,
    submitting, setSubmitting, loadingIds, idPickerApp, setIdPickerApp,
    idSearch, setIdSearch, manualId, setManualId,
    identifierByKey, pickerFilteredIds, workingMap, filteredDelegates, filteredVehicles,
  };
}
