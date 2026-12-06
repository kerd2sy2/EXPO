import { useRef, useEffect } from 'react';
import { AppState } from 'react-native';
import { workApi } from '../../../../../services/shift/work';
import { shiftSyncQueue } from '../services/shiftSyncQueue';
import { UseShiftControllerParams } from './shiftControllerHelpers';
import { buildShiftStartActions } from './shiftStartActions';
import { buildShiftSwapActions } from './shiftSwapActions';
import { buildShiftEndActions } from './shiftEndActions';

export function useShiftController(params: UseShiftControllerParams) {
  const {
    employee,
    setEmployee,
    activeSession,
    setActiveSession,
    setIsSessionSyncing,
    setSubmitting,
    setCurrentTab,
    mainScrollRef,
    setAlertConfig,
    setShowPlateScannerModal,
    setOilChangeModalState,
    setSelectedHistoryMonthKey,
    setSelectedHistoryMonthLabel,
    fetchHistory,
    lang,
    isRTL,
    t,
    enteredMotorcycle,
    setEnteredMotorcycle,
    startKm,
    setStartKm,
    startKmImage,
    setStartKmImage,
    startKmImageRef,
    startPlateImage,
    setStartPlateImage,
    startPlateImageRef,
    isPlateConfirmed,
    setIsPlateConfirmed,
    startNotes,
    setStartNotes,
    setAutoKmFetched,
    isOdometerBroken,
    setActiveBikeRegistrationImage,
    setNeedsOilChange,
    isTakingPhotoRef,
    endKm,
    setEndKm,
    endKmImage,
    setEndKmImage,
    endKmImageRef,
    ordersCount,
    setOrdersCount,
    appOrders,
    setAppOrders,
    fuelCost,
    setFuelCost,
    endNotes,
    setEndNotes,
  } = params;

  const vehicleBrandRef = useRef<string>('');
  const activePlate = activeSession?.motorcycle_number || enteredMotorcycle || employee?.motorcycle_number || '';
  useEffect(() => {
    if (!employee?.id || !activePlate.trim()) return;
    workApi.getLastKM(employee.id, activePlate.trim()).then((r) => {
      if (r?.vehicle_brand) vehicleBrandRef.current = r.vehicle_brand;
    }).catch(() => {});
  }, [employee?.id, activePlate]);

  // Register background shift sync queue callbacks & auto-flush on mount / foreground
  useEffect(() => {
    shiftSyncQueue.setCallbacks({
      onStartSynced: (confirmed) => {
        setActiveSession(confirmed);
        if (employee?.id) fetchHistory(employee.id).catch(() => {});
        workApi.getMe(true).then((me) => { if (me) setEmployee(me); }).catch(() => {});
      },
      onEndSynced: (empId) => {
        fetchHistory(empId).catch(() => {});
        workApi.getMe(true).then((me) => { if (me) setEmployee(me); }).catch(() => {});
      },
      onStartRejected: (message) => {
        setActiveSession(null);
        setAlertConfig({
          type: 'error',
          title: lang === 'ar' ? 'تعذر بدء الدوام' : 'Shift Error',
          message,
        });
      },
    });
    shiftSyncQueue.flush().catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') shiftSyncQueue.flush().catch(() => {});
    });
    return () => sub.remove();
  }, [employee?.id, lang]);

  const confirmedHighDistanceRef = useRef<number | null>(null);
  useEffect(() => { confirmedHighDistanceRef.current = null; }, [endKm]);

  const {
    takeOdometerPhoto,
    handleStartShiftClick,
    handleNavigateToTab,
    handleStartShift,
  } = buildShiftStartActions({
    employee, setEmployee, activeSession, setActiveSession, setIsSessionSyncing,
    setSubmitting, setCurrentTab, mainScrollRef, setAlertConfig,
    setSelectedHistoryMonthKey, setSelectedHistoryMonthLabel, fetchHistory,
    lang, isRTL, t, enteredMotorcycle, setEnteredMotorcycle,
    startKm, setStartKm, startKmImage, setStartKmImage, startKmImageRef,
    startPlateImage, setStartPlateImage, startPlateImageRef,
    isPlateConfirmed, setIsPlateConfirmed, startNotes, setStartNotes,
    setAutoKmFetched, isOdometerBroken, isTakingPhotoRef,
    setEndKmImage, endKmImageRef, vehicleBrandRef,
  });

  const {
    handleScanPlate,
    handleClosePlateScanner,
    handleRecheckOil,
    handleProcessPlateScan,
  } = buildShiftSwapActions({
    employee, setCurrentTab, mainScrollRef, setAlertConfig,
    setShowPlateScannerModal, setOilChangeModalState, lang,
    enteredMotorcycle, setEnteredMotorcycle, setStartKm,
    setStartPlateImage, startPlateImageRef, setIsPlateConfirmed,
    setAutoKmFetched, setActiveBikeRegistrationImage, setNeedsOilChange,
  });

  const { handleCheckEndKmDistance, handleEndShift } = buildShiftEndActions({
    employee, setEmployee, activeSession, setActiveSession, setIsSessionSyncing,
    setSubmitting, setCurrentTab, mainScrollRef, setAlertConfig,
    setSelectedHistoryMonthKey, setSelectedHistoryMonthLabel, fetchHistory,
    lang, t, setEnteredMotorcycle, isOdometerBroken, setActiveBikeRegistrationImage,
    endKm, setEndKm, endKmImage, setEndKmImage, endKmImageRef,
    ordersCount, setOrdersCount, appOrders, setAppOrders,
    fuelCost, setFuelCost, endNotes, setEndNotes,
    confirmedHighDistanceRef, vehicleBrandRef,
  });

  return {
    takeOdometerPhoto,
    handleScanPlate,
    handleClosePlateScanner,
    handleStartShiftClick,
    handleNavigateToTab,
    handleRecheckOil,
    handleProcessPlateScan,
    handleStartShift,
    handleEndShift,
    handleCheckEndKmDistance,
  };
}
