import React from 'react';
import { ScrollView } from 'react-native';
import {
  EmployeeProfile,
  Language,
  TabType,
} from '../../../../../types/delegate';
import { workApi } from '../../../../../services/shift/work';
import { AlertModalConfig } from '../../../../../components/modals/common/ActionAlert';
import { isBrokenOdometerBike } from './shiftControllerHelpers';

export interface BuildShiftSwapActionsParams {
  employee: EmployeeProfile | null;
  setCurrentTab: (tab: TabType) => void;
  mainScrollRef: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  setAlertConfig: (config: AlertModalConfig | null) => void;
  setShowPlateScannerModal: (visible: boolean) => void;
  setOilChangeModalState: React.Dispatch<
    React.SetStateAction<{ visible: boolean; bikeNumber: string }>
  >;
  lang: Language;
  enteredMotorcycle: string;
  setEnteredMotorcycle: React.Dispatch<React.SetStateAction<string>>;
  setStartKm: React.Dispatch<React.SetStateAction<string>>;
  setStartPlateImage: React.Dispatch<React.SetStateAction<string | null>>;
  startPlateImageRef: React.MutableRefObject<string | null>;
  setIsPlateConfirmed: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoKmFetched: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveBikeRegistrationImage: React.Dispatch<React.SetStateAction<string | null>>;
  setNeedsOilChange: React.Dispatch<React.SetStateAction<boolean>>;
}

export function buildShiftSwapActions({
  employee,
  setCurrentTab,
  mainScrollRef,
  setAlertConfig,
  setShowPlateScannerModal,
  setOilChangeModalState,
  lang,
  enteredMotorcycle,
  setEnteredMotorcycle,
  setStartKm,
  setStartPlateImage,
  startPlateImageRef,
  setIsPlateConfirmed,
  setAutoKmFetched,
  setActiveBikeRegistrationImage,
  setNeedsOilChange,
}: BuildShiftSwapActionsParams) {
  const handleScanPlate = () => {
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    setCurrentTab('select-bike');
  };

  const handleClosePlateScanner = () => {
    setShowPlateScannerModal(false);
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

  return {
    handleScanPlate,
    handleClosePlateScanner,
    handleRecheckOil,
    handleProcessPlateScan,
  };
}
