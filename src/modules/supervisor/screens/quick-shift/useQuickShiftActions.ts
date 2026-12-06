import { useCallback } from 'react';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { workApi } from '../../../../services/shift/work';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import {
  AssignedAppsMap,
  DeliveryPlatformKey,
  NormalizedIdentifier,
  parseAssignedAppsMap,
  toBackendAppName,
} from '../../modals/edit-employee/helpers';
import { SelectedPlatformItem } from './QuickShiftBikeAndAppsCard';

interface UseQuickShiftActionsParams {
  state: ReturnType<typeof import('./useQuickShiftState').useQuickShiftState>;
  vehicles: VehicleItem[];
  onCompleted: () => void;
}

export function useQuickShiftActions({ state, vehicles, onCompleted }: UseQuickShiftActionsParams) {
  const {
    selected, setSelected, setWorkingAction, bikeNum, setBikeNum,
    setBikePickerOpen, setBikeSearch, kmValue, setKmValue, setLastKnownKm,
    setLoadingKm, selectedApps, setSelectedApps, ordersValue, setOrdersValue,
    fuelValue, setFuelValue, setSubmitting, idPickerApp, setIdPickerApp,
    setIdSearch, workingMap,
  } = state;

  const loadLastKm = useCallback(
    async (empId: string, plate: string, fallbackKm?: number) => {
      const clean = plate.trim();
      if (!clean) {
        setLastKnownKm(null);
        return;
      }
      setLoadingKm(true);
      try {
        const res = await workApi.getLastKM(empId, clean);
        const found = res?.last_end_km || res?.last_start_km || fallbackKm || 0;
        if (found > 0) {
          setLastKnownKm(found);
          setKmValue(String(found));
        } else {
          setLastKnownKm(null);
        }
      } catch {
        if (fallbackKm && fallbackKm > 0) {
          setLastKnownKm(fallbackKm);
          setKmValue(String(fallbackKm));
        }
      } finally {
        setLoadingKm(false);
      }
    },
    [setLastKnownKm, setLoadingKm, setKmValue]
  );

  const handlePickDelegate = useCallback(
    (emp: DelegateWithStatus) => {
      const workingInfo = workingMap.get(String(emp.id));
      const merged: DelegateWithStatus = {
        ...emp,
        ...(workingInfo || {}),
        is_working: Boolean(
          workingInfo &&
            (workingInfo.active_session_id || workingInfo.shift_start_time || workingInfo.active_session)
        ),
      };
      setSelected(merged);
      setWorkingAction('end');
      const initialPlate = merged.active_motorcycle || merged.motorcycle_number || '';
      setBikeNum(initialPlate);
      setBikePickerOpen(false);
      setBikeSearch('');
      setOrdersValue('');
      setFuelValue('');
      setLastKnownKm(null);
      setKmValue('');

      const appsMap = parseAssignedAppsMap(
        (merged as any).assigned_apps,
        merged.application_type,
        merged.application_id
      );
      const initialApps: SelectedPlatformItem[] = (Object.entries(appsMap) as Array<[DeliveryPlatformKey, string]>)
        .filter(([, code]) => Boolean(code))
        .map(([appKey, code]) => ({ appKey, code }));
      setSelectedApps(initialApps);

      if (!merged.is_working && initialPlate) {
        const veh = vehicles.find(
          (v) => v.plate_number?.trim().toLowerCase() === initialPlate.trim().toLowerCase()
        );
        void loadLastKm(merged.id, initialPlate, veh?.current_km);
      }
    },
    [workingMap, vehicles, loadLastKm, setSelected, setWorkingAction, setBikeNum, setBikePickerOpen, setBikeSearch, setOrdersValue, setFuelValue, setLastKnownKm, setKmValue, setSelectedApps]
  );

  const handleSelectVehicle = useCallback(
    (veh: VehicleItem) => {
      const pl = veh.plate_number.trim();
      setBikeNum(pl);
      setBikePickerOpen(false);
      setBikeSearch('');
      if (selected) void loadLastKm(selected.id, pl, veh.current_km);
    },
    [selected, loadLastKm, setBikeNum, setBikePickerOpen, setBikeSearch]
  );

  const toggleApp = useCallback(
    (key: DeliveryPlatformKey) => {
      setSelectedApps((prev) => {
        if (prev.some((a) => a.appKey === key)) return prev.filter((a) => a.appKey !== key);
        return [...prev, { appKey: key, code: '' }];
      });
    },
    [setSelectedApps]
  );

  const handleSelectIdentifier = useCallback(
    (item: NormalizedIdentifier) => {
      if (!idPickerApp) return;
      setSelectedApps((prev) =>
        prev.map((a) => (a.appKey === idPickerApp ? { ...a, code: item.code } : a))
      );
      setIdPickerApp(null);
      setIdSearch('');
    },
    [idPickerApp, setSelectedApps, setIdPickerApp, setIdSearch]
  );

  const handleSubmit = async () => {
    if (!selected) return;
    const isEnd = Boolean(selected.is_working);

    if (!isEnd && !bikeNum.trim()) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'يرجى اختيار الدباب أولاً.' });
      return;
    }
    if (!kmValue.trim() || isNaN(Number(toEnglishDigits(kmValue)))) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'يرجى إدخال قراءة العداد بشكل صحيح.' });
      return;
    }

    try {
      setSubmitting(true);
      const numericKm = Number(toEnglishDigits(kmValue));

      if (!isEnd) {
        const appsMap: AssignedAppsMap = {};
        selectedApps.forEach((a) => {
          if (a.code.trim()) appsMap[a.appKey] = a.code.trim();
        });
        const primary = selectedApps.find((a) => a.code.trim());
        const updatePayload: Record<string, any> = {
          motorcycle_number: bikeNum.trim(),
          assigned_apps: JSON.stringify(appsMap),
        };
        if (primary) {
          updatePayload.application_type = toBackendAppName(primary.appKey);
          updatePayload.application_id = primary.code.trim();
        }
        await supervisorApi.updateEmployee(selected.id, updatePayload).catch(() => {});

        await supervisorApi.startShiftOverride({
          employeeId: selected.id,
          motorcycleNumber: bikeNum.trim(),
          startKm: numericKm,
          overrideReason: 'بدء وردية من الإشراف',
        });
      } else {
        await supervisorApi.endShiftOverride({
          employeeId: selected.id,
          endKm: numericKm,
          ordersCount: Number(toEnglishDigits(ordersValue)) || 0,
          fuelCost: Number(toEnglishDigits(fuelValue)) || 0,
          overrideReason: 'إنهاء وردية من الإشراف',
        });
      }

      const empName = selected.name;
      setSelected(null);
      onCompleted();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: isEnd ? 'تم إنهاء الشفت' : 'تم بدء الشفت',
          message: isEnd
            ? `تم إنهاء شفت المندوب (${empName}) بنجاح.`
            : `تم بدء شفت المندوب (${empName}) على الدباب (${bikeNum.trim()}) بنجاح.`,
        });
      }, 150);
    } catch (e: any) {
      showBottomAlert({
        type: 'error',
        title: 'تعذر تنفيذ العملية',
        message: e?.message || 'حدث خطأ أثناء تنفيذ العملية.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return { handlePickDelegate, handleSelectVehicle, toggleApp, handleSelectIdentifier, handleSubmit };
}
