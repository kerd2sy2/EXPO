import { useRef, useEffect } from 'react';
import { AppState } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { TabType, WorkSession } from '../../../types/delegate';
import { workApi } from '../../../services/shift/work';
import { getCurrentMonthInfo } from '../../../screens/history/History';
import { shiftSessionService } from '../services/shiftSessionService';
import { shiftSyncQueue } from '../services/shiftSyncQueue';
import {
  UseShiftControllerParams,
  isBrokenOdometerBike,
} from './shiftControllerHelpers';
import { buildShiftEndActions } from './shiftEndActions';
import { normalizeOdometerKmForBrand } from '@shared/utils/plateUtils';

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

  const takeOdometerPhoto = async (type: 'start' | 'end') => {
    isTakingPhotoRef.current = true;
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        setAlertConfig({
          type: 'camera_permission',
          title: lang === 'ar' ? 'إذن استخدام الكاميرا مطلوب' : 'Camera Access Required',
          message:
            lang === 'ar'
              ? 'يرجى السماح للتطبيق باستخدام الكاميرا لالتقاط صورة واضحة لعداد الدراجة.'
              : 'Please allow camera access to take odometer photos for your shift records.',
          primaryButtonText: lang === 'ar' ? 'فتح إعدادات الهاتف' : 'Open Settings',
          secondaryButtonText: isRTL ? 'لاحقاً' : 'Later',
        });
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.6,
        base64: false,
        cameraType: (ImagePicker.CameraType?.back ?? 'back') as ImagePicker.CameraType,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const rawAsset = result.assets[0];
        const manipulated = await ImageManipulator.manipulateAsync(
          rawAsset.uri,
          [{ resize: { width: 720 } }],
          { compress: 0.4, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );
        const base64Uri = manipulated.base64
          ? `data:image/jpeg;base64,${manipulated.base64}`
          : manipulated.uri;

        if (type === 'start') {
          startKmImageRef.current = base64Uri;
          setStartKmImage(manipulated.uri);
        } else {
          endKmImageRef.current = base64Uri;
          setEndKmImage(manipulated.uri);
        }
      }
    } catch (err) {
      console.error('Camera capture error:', err);
      setAlertConfig({
        type: 'error',
        title: lang === 'ar' ? 'خطأ في الكاميرا' : 'Camera Error',
        message:
          lang === 'ar'
            ? 'تعذر فتح الكاميرا، يرجى المحاولة مرة أخرى'
            : 'Could not launch camera, please try again.',
      });
    } finally {
      setTimeout(() => {
        isTakingPhotoRef.current = false;
      }, 1000);
    }
  };

  const handleScanPlate = () => {
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    setCurrentTab('select-bike');
  };

  const handleClosePlateScanner = () => {
    setShowPlateScannerModal(false);
  };

  const handleStartShiftClick = () => {
    const currentAssigned = employee?.motorcycle_number?.trim() || '';
    if (!activeSession && currentAssigned) {
      if (enteredMotorcycle !== currentAssigned) {
        setEnteredMotorcycle(currentAssigned);
      }
      setIsPlateConfirmed(true);
      mainScrollRef.current?.scrollTo({ y: 0, animated: false });
      setCurrentTab('shift');
    } else if (!activeSession && !isPlateConfirmed) {
      mainScrollRef.current?.scrollTo({ y: 0, animated: false });
      setCurrentTab('select-bike');
    } else {
      mainScrollRef.current?.scrollTo({ y: 0, animated: false });
      setCurrentTab('shift');
    }
  };

  const handleNavigateToTab = (tab: TabType) => {
    const currentAssigned = employee?.motorcycle_number?.trim() || '';
    if (tab === 'shift' && !activeSession && currentAssigned) {
      if (enteredMotorcycle !== currentAssigned) {
        setEnteredMotorcycle(currentAssigned);
      }
      setIsPlateConfirmed(true);
    } else if (tab === 'shift' && !activeSession && !isPlateConfirmed) {
      mainScrollRef.current?.scrollTo({ y: 0, animated: false });
      setCurrentTab('select-bike');
      return;
    }
    if (tab === 'shift' && activeSession) {
      // Refresh employee profile in background so any app added by supervisor mid-shift appears on End Shift
      workApi
        .getMe(true)
        .then((fresh) => {
          if (fresh && fresh.id) setEmployee(fresh);
        })
        .catch(() => {});
    }
    if (tab === 'history') {
      const currentMonth = getCurrentMonthInfo(lang);
      setSelectedHistoryMonthKey(currentMonth.key);
      setSelectedHistoryMonthLabel(currentMonth.label);
      if (employee?.id) {
        fetchHistory(employee.id).catch(() => {});
      }
    }
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    setCurrentTab(tab);
  };

  const handleRecheckOil = async () => {
    if (!employee) return;
    const bikeToCheck = enteredMotorcycle || employee.motorcycle_number;
    if (!bikeToCheck) return;

    try {
      const res = await workApi.getLastKM(employee.id, bikeToCheck);
      setNeedsOilChange(Boolean(res?.needs_oil_change));
      if (res?.needs_oil_change) {
        setAlertConfig({
          type: 'warning',
          title: lang === 'ar' ? 'ما زال تغيير الزيت مطلوباً' : 'Oil Change Still Required',
          message:
            lang === 'ar'
              ? 'الدباب يحتاج الى تغير زيت ارجع لى المشرف لصرف زيت للدباب'
              : 'Motorcycle requires an oil change. Please return to supervisor to dispense oil.',
        });
      } else {
        setIsPlateConfirmed(true);
        if (res?.registration_image) {
          setActiveBikeRegistrationImage(res.registration_image);
        }
        const broken = isBrokenOdometerBike(res?.is_odometer_broken, bikeToCheck);
        if (broken) {
          setStartKm('0');
          setAutoKmFetched(false);
        } else if (res && res.last_end_km > 0) {
          setStartKm(String(res.last_end_km));
          setAutoKmFetched(true);
        }
        setAlertConfig({
          type: 'success',
          title: lang === 'ar' ? 'تم التحقق بنجاح' : 'Oil Status Verified',
          message:
            lang === 'ar'
              ? 'تم التحقق من جاهزية الدباب وصرف الزيت بنجاح. يمكنك الآن بدء الدوام.'
              : 'Oil change has been verified successfully. You can now start your shift.',
        });
        setCurrentTab('shift');
        mainScrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    } catch (err) {
      console.error('Error rechecking oil status:', err);
      setAlertConfig({
        type: 'error',
        title: lang === 'ar' ? 'خطأ في الاتصال' : 'Connection Error',
        message:
          lang === 'ar'
            ? 'تعذر التحقق من حالة الزيت، يرجى المحاولة مرة أخرى'
            : 'Could not check oil status, please try again.',
      });
    }
  };

  const handleProcessPlateScan = async (imageUri: string, base64Uri: string, plateData?: any) => {
    setShowPlateScannerModal(false);
    setIsPlateConfirmed(true);
    setCurrentTab('shift');
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });

    startPlateImageRef.current = base64Uri;
    setStartPlateImage(imageUri);

    const combined =
      plateData &&
      (plateData.full_plate ||
        (plateData.letters ? `${plateData.digits} ${plateData.letters}` : plateData.digits));

    if (combined) {
      setEnteredMotorcycle(combined);
    }

    const bikeNumber = combined || enteredMotorcycle;
    if (bikeNumber && base64Uri) {
      workApi.sendPlateFeedback({
        image: base64Uri,
        confirmed_plate: bikeNumber,
        raw_ocr_text: plateData?.raw_text || '',
        engine_used: plateData?.engine || 'mobile_confirm',
        confidence: plateData?.confidence || 1,
        was_corrected: Boolean(plateData?.was_corrected),
        employee_id: employee?.id || '',
      }).catch(() => {});
    }
    if (bikeNumber && employee) {
      try {
        const res = await workApi.getLastKM(employee.id, bikeNumber);
        if (res?.registration_image) {
          setActiveBikeRegistrationImage(res.registration_image);
        }
        const broken = isBrokenOdometerBike(res?.is_odometer_broken, bikeNumber);
        if (broken) {
          setStartKm('0');
          setAutoKmFetched(false);
        } else if (res && res.last_end_km > 0) {
          setStartKm(String(res.last_end_km));
          setAutoKmFetched(true);
        }

        setNeedsOilChange(Boolean(res?.needs_oil_change));

        if (res?.needs_oil_change) {
          setIsPlateConfirmed(false);
          setOilChangeModalState({
            visible: false,
            bikeNumber,
          });
          setCurrentTab('oil-change');
          mainScrollRef.current?.scrollTo({ y: 0, animated: true });
        }
      } catch (err) {
        console.log('Error checking bike oil/km after scan:', err);
      }
    }
  };

  const proceedStartShift = async (
    startVal: number,
    photoUri: string,
    platePhotoUri?: string | null
  ) => {
    if (!employee) return;

    const savedMoto = enteredMotorcycle.trim();
    const savedPlatePhoto = platePhotoUri || startPlateImageRef.current || startPlateImage;
    const notesSnapshot = startNotes;
    const localId = `local_${Date.now()}`;

    const optimisticSession: WorkSession = {
      id: localId,
      employee_id: employee.id,
      motorcycle_number: savedMoto,
      start_km: startVal,
      end_km: 0,
      distance: 0,
      orders_count: 0,
      fuel_cost: 0,
      start_time: new Date().toISOString(),
      end_time: null,
      start_km_image: photoUri || undefined,
      status: 'ACTIVE',
    };

    // 1. Batch tab navigation + state updates synchronously in ONE render frame
    //    so ShiftScreen never flashes the End Shift screen before navigating to Home.
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    setCurrentTab('home');
    setActiveSession(optimisticSession);
    setIsSessionSyncing(false);
    setSubmitting(false);
    setStartKm('');
    startKmImageRef.current = null;
    setStartKmImage(null);
    startPlateImageRef.current = null;
    setStartPlateImage(null);
    setIsPlateConfirmed(false);
    setStartNotes('');
    setAutoKmFetched(false);

    // 2. Persist optimistic session & START op to local FIFO queue in background
    await shiftSessionService.confirmShiftStarted(
      optimisticSession,
      employee.id,
      savedMoto,
      startVal
    );
    await shiftSyncQueue.enqueueStart(
      {
        employee_id: employee.id,
        motorcycle_number: savedMoto,
        start_km: startVal,
        start_km_image: photoUri || undefined,
        start_plate_image: savedPlatePhoto || undefined,
        notes: notesSnapshot,
      },
      localId
    );
  };

  const handleStartShift = async () => {
    if (!employee) return;

    if (!enteredMotorcycle.trim()) {
      setAlertConfig({
        type: 'warning',
        title: t.actualBikeNumber,
        message: t.actualBikePlaceholder,
      });
      return;
    }

    const isAssignedBikeConfirmed =
      Boolean(employee?.motorcycle_number) &&
      Boolean(enteredMotorcycle) &&
      (enteredMotorcycle.trim().toLowerCase() === employee?.motorcycle_number?.trim().toLowerCase() ||
        enteredMotorcycle.trim().replace(/\s+/g, '').toLowerCase() ===
          employee?.motorcycle_number?.trim().replace(/\s+/g, '').toLowerCase());

    const platePhoto = startPlateImageRef.current || startPlateImage;
    if (!platePhoto && !isAssignedBikeConfirmed) {
      setAlertConfig({
        type: 'warning',
        title: lang === 'ar' ? 'تصوير اللوحة إلزامي' : 'Plate Photo Required',
        message:
          lang === 'ar'
            ? 'يجب مسح وتصوير لوحة الدباب بالكاميرا لتوثيق اللوحة وإثبات وجودها قبل بدء الدوام.'
            : 'You must scan/capture the motorcycle plate photo before starting your shift.',
      });
      setIsPlateConfirmed(false);
      return;
    }

    let startVal = normalizeOdometerKmForBrand(startKm, vehicleBrandRef.current);
    let photoUri = startKmImageRef.current || startKmImage;

    if (!isOdometerBroken) {
      if (!startKm || isNaN(startVal) || startVal <= 0) {
        setAlertConfig({
          type: 'warning',
          title: t.startKmInputLabel,
          message: t.startKmPlaceholder,
        });
        return;
      }

      if (!photoUri) {
        setAlertConfig({
          type: 'warning',
          title: t.startKmPhotoLabel,
          message: t.odometerGuideSub,
        });
        return;
      }
    } else {
      startVal = 0;
      photoUri = '';
    }

    proceedStartShift(startVal, photoUri, platePhoto);
  };

  const vehicleBrandRef = useRef<string>('');
  const activePlate = activeSession?.motorcycle_number || enteredMotorcycle || employee?.motorcycle_number || '';
  useEffect(() => {
    if (!employee?.id || !activePlate.trim()) return;
    workApi.getLastKM(employee.id, activePlate.trim()).then((r) => { if (r?.vehicle_brand) vehicleBrandRef.current = r.vehicle_brand; }).catch(() => {});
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
