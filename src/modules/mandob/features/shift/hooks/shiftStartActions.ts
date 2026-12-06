import React from 'react';
import { ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  EmployeeProfile,
  Language,
  TabType,
  WorkSession,
} from '../../../../../types/delegate';
import { workApi } from '../../../../../services/shift/work';
import { AlertModalConfig } from '../../../../../components/modals/common/ActionAlert';
import { getCurrentMonthInfo } from '../../../screens/history/History';
import { shiftSessionService } from '@shared/services/shiftSessionService';
import { shiftSyncQueue } from '../services/shiftSyncQueue';
import { normalizeOdometerKmForBrand } from '@shared/utils/plateUtils';

export interface BuildShiftStartActionsParams {
  employee: EmployeeProfile | null;
  setEmployee: React.Dispatch<React.SetStateAction<EmployeeProfile | null>>;
  activeSession: WorkSession | null;
  setActiveSession: React.Dispatch<React.SetStateAction<WorkSession | null>>;
  setIsSessionSyncing: React.Dispatch<React.SetStateAction<boolean>>;
  setSubmitting: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentTab: (tab: TabType) => void;
  mainScrollRef: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  setAlertConfig: (config: AlertModalConfig | null) => void;
  setSelectedHistoryMonthKey: (key: string | null) => void;
  setSelectedHistoryMonthLabel: (label: string | null) => void;
  fetchHistory: (employeeId: string) => Promise<void>;
  lang: Language;
  isRTL: boolean;
  t: any;
  enteredMotorcycle: string;
  setEnteredMotorcycle: React.Dispatch<React.SetStateAction<string>>;
  startKm: string;
  setStartKm: React.Dispatch<React.SetStateAction<string>>;
  startKmImage: string | null;
  setStartKmImage: React.Dispatch<React.SetStateAction<string | null>>;
  startKmImageRef: React.MutableRefObject<string | null>;
  startPlateImage: string | null;
  setStartPlateImage: React.Dispatch<React.SetStateAction<string | null>>;
  startPlateImageRef: React.MutableRefObject<string | null>;
  isPlateConfirmed: boolean;
  setIsPlateConfirmed: React.Dispatch<React.SetStateAction<boolean>>;
  startNotes: string;
  setStartNotes: React.Dispatch<React.SetStateAction<string>>;
  setAutoKmFetched: React.Dispatch<React.SetStateAction<boolean>>;
  isOdometerBroken: boolean;
  isTakingPhotoRef: React.MutableRefObject<boolean>;
  setEndKmImage: React.Dispatch<React.SetStateAction<string | null>>;
  endKmImageRef: React.MutableRefObject<string | null>;
  vehicleBrandRef: React.MutableRefObject<string>;
}

export function buildShiftStartActions({
  employee,
  setEmployee,
  activeSession,
  setActiveSession,
  setIsSessionSyncing,
  setSubmitting,
  setCurrentTab,
  mainScrollRef,
  setAlertConfig,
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
  isTakingPhotoRef,
  setEndKmImage,
  endKmImageRef,
  vehicleBrandRef,
}: BuildShiftStartActionsParams) {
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

  return {
    takeOdometerPhoto,
    handleStartShiftClick,
    handleNavigateToTab,
    handleStartShift,
  };
}
