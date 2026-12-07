import React from 'react';
import { ScrollView } from 'react-native';
import {
  EmployeeProfile,
  WorkSession,
  TabType,
  Language,
} from '../../../../../types/delegate';
import { workApi } from '../../../../../services/shift/work';
import { saveCachedUser } from '../../../../../services/api';
import { AlertModalConfig } from '../../../../../components/modals/common/ActionAlert';
import { getCurrentMonthInfo } from '../../../screens/history/History';
import { shiftSessionService } from '@shared/services/shiftSessionService';
import { shiftSyncQueue } from '../services/shiftSyncQueue';
import {
  getDistanceAlertMsg,
  getDistanceAlertTitle,
  getConfirmBtnText,
  getEditBtnText,
  checkLateNightShortShift,
  getForgotShiftTitle,
  getForgotShiftMsg,
  getForgotShiftPrimaryBtn,
  getForgotShiftSecondaryBtn,
} from './shiftControllerHelpers';
import { AppOrderItem, parseAssignedApps } from '../../../../../utils/assignedAppsHelper';
import { normalizeOdometerKmForBrand } from '@shared/utils/plateUtils';
import { revertAllTempDriversOnShiftEnd } from '../../../../../features/nfc-bike-key';

export interface BuildShiftEndActionsParams {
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
  t: any;
  setEnteredMotorcycle: React.Dispatch<React.SetStateAction<string>>;
  isOdometerBroken: boolean;
  setActiveBikeRegistrationImage: React.Dispatch<React.SetStateAction<string | null>>;
  endKm: string;
  setEndKm: React.Dispatch<React.SetStateAction<string>>;
  endKmImage: string | null;
  setEndKmImage: React.Dispatch<React.SetStateAction<string | null>>;
  endKmImageRef: React.MutableRefObject<string | null>;
  ordersCount: string;
  setOrdersCount: React.Dispatch<React.SetStateAction<string>>;
  appOrders: Record<string, string>;
  setAppOrders: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  fuelCost: string;
  setFuelCost: React.Dispatch<React.SetStateAction<string>>;
  endNotes: string;
  setEndNotes: React.Dispatch<React.SetStateAction<string>>;
  confirmedHighDistanceRef: React.MutableRefObject<number | null>;
  vehicleBrandRef?: React.MutableRefObject<string>;
}

export function buildShiftEndActions({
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
  t,
  setEnteredMotorcycle,
  isOdometerBroken,
  setActiveBikeRegistrationImage,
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
  confirmedHighDistanceRef,
  vehicleBrandRef,
}: BuildShiftEndActionsParams) {
  const proceedEndShift = async (
    endVal: number,
    _distanceVal: number,
    countVal: number,
    fuelVal: number,
    photoUri: string | null,
    isExemptOdometer: boolean,
    appOrdersPayload?: AppOrderItem[],
    recordForDate?: string
  ) => {
    if (!employee || !activeSession) return;

    const savedPhoto = isExemptOdometer ? undefined : photoUri || undefined;
    const empId = employee.id;
    const notesSnapshot = endNotes;

    // 1. Batch tab navigation + state updates synchronously in ONE render frame
    //    so ShiftScreen never flashes the Start Shift screen before navigating to History.
    const currentMonth = getCurrentMonthInfo(lang);
    setSelectedHistoryMonthKey(currentMonth.key);
    setSelectedHistoryMonthLabel(currentMonth.label);
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
    setCurrentTab('history');
    setActiveSession(null);
    setIsSessionSyncing(false);
    setSubmitting(false);
    setActiveBikeRegistrationImage(null);
    setEndKm('');
    endKmImageRef.current = null;
    setEndKmImage(null);
    setOrdersCount('');
    setAppOrders({});
    setFuelCost('');
    setEndNotes('');

    // 2. Persist session end & END op to local FIFO queue & trigger background sync
    await shiftSessionService.confirmShiftEnded();
    void revertAllTempDriversOnShiftEnd().catch(() => {});
    await shiftSyncQueue.enqueueEnd({
      employee_id: empId,
      end_km: endVal,
      orders_count: countVal,
      app_orders: appOrdersPayload && appOrdersPayload.length > 0 ? appOrdersPayload : undefined,
      fuel_cost: fuelVal,
      end_km_image: savedPhoto,
      notes: notesSnapshot,
      record_for_date: recordForDate,
    });

    // Background profile refresh (non-blocking)
    workApi
      .getMe(true)
      .then(async (fresh) => {
        if (fresh && fresh.id) {
          setEmployee(fresh);
          if (fresh.motorcycle_number) {
            setEnteredMotorcycle(fresh.motorcycle_number);
          }
          await saveCachedUser(fresh);
        }
      })
      .catch(() => {});
  };

  const confirmLateNightOrProceed = (
    endVal: number,
    distanceVal: number,
    countVal: number,
    fuelVal: number,
    photoUri: string | null,
    isExemptOdometer: boolean,
    appOrdersPayload?: AppOrderItem[]
  ) => {
    const lateCheck = checkLateNightShortShift(activeSession?.start_time);
    if (lateCheck.shouldPrompt) {
      setAlertConfig({
        type: 'confirm',
        title: getForgotShiftTitle(lang),
        message: getForgotShiftMsg(lang, lateCheck.yesterdayDate),
        primaryButtonText: getForgotShiftPrimaryBtn(lang, lateCheck.yesterdayDate),
        secondaryButtonText: getForgotShiftSecondaryBtn(lang),
        onPrimaryPress: () => {
          setAlertConfig(null);
          proceedEndShift(
            endVal,
            distanceVal,
            countVal,
            fuelVal,
            photoUri,
            isExemptOdometer,
            appOrdersPayload,
            lateCheck.yesterdayDate
          );
        },
        onSecondaryPress: () => {
          setAlertConfig(null);
          proceedEndShift(
            endVal,
            distanceVal,
            countVal,
            fuelVal,
            photoUri,
            isExemptOdometer,
            appOrdersPayload
          );
        },
      });
      return;
    }

    proceedEndShift(
      endVal,
      distanceVal,
      countVal,
      fuelVal,
      photoUri,
      isExemptOdometer,
      appOrdersPayload
    );
  };

  const confirmOrProceedOrders = (
    endVal: number,
    distanceVal: number,
    countVal: number,
    fuelVal: number,
    photoUri: string | null,
    isExemptOdometer: boolean,
    appOrdersPayload?: AppOrderItem[]
  ) => {
    if (countVal < 1) {
      setAlertConfig({
        type: 'confirm',
        title: lang === 'ar' ? 'تأكيد عدد الطلبات' : 'Confirm Orders Count',
        message:
          lang === 'ar'
            ? 'هل أنت متأكد أن عدد الطلبات هو 0؟'
            : 'Are you sure the orders count is 0?',
        primaryButtonText: lang === 'ar' ? 'نعم، تأكيد إنهاء الدوام' : 'Yes, End Shift',
        secondaryButtonText: lang === 'ar' ? 'تعديل عدد الطلبات' : 'Edit Orders',
        onPrimaryPress: () => {
          confirmLateNightOrProceed(
            endVal,
            distanceVal,
            countVal,
            fuelVal,
            photoUri,
            isExemptOdometer,
            appOrdersPayload
          );
        },
      });
      return;
    }
    confirmLateNightOrProceed(
      endVal,
      distanceVal,
      countVal,
      fuelVal,
      photoUri,
      isExemptOdometer,
      appOrdersPayload
    );
  };

  const showInvalidEndKmError = (endVal: number, startVal: number) => {
    const isEqual = endVal === startVal;
    const title =
      lang === 'en'
        ? 'Invalid End Odometer'
        : lang === 'ur'
          ? 'آخری میٹر ریڈنگ غلط ہے'
          : lang === 'bn'
            ? 'শেষের মিটার রিডিং সঠিক নয়'
            : 'خطأ في قراءة عداد النهاية';
    const message = isEqual
      ? lang === 'en'
        ? `End odometer (${endVal}) cannot be the same as Start odometer (${startVal}). Please enter the actual current reading.`
        : lang === 'ur'
          ? `آخری میٹر (${endVal}) اور ابتدائی میٹر (${startVal}) ایک جیسے نہیں ہو سکتے۔ براہ کرم درست ریڈنگ درج کریں۔`
          : lang === 'bn'
            ? `শেষের মিটার (${endVal}) এবং শুরুর মিটার (${startVal}) একই হতে পারে না। সঠিক রিডিং লিখুন।`
            : `عداد النهاية (${endVal}) لا يصح أن يكون مطابقاً لعداد البداية (${startVal})، يرجى إدخال القراءة الفعلية الحالية.`
      : lang === 'en'
        ? `End odometer (${endVal}) cannot be less than Start odometer (${startVal}).`
        : lang === 'ur'
          ? `آخری میٹر (${endVal}) ابتدائی میٹر (${startVal}) سے کم نہیں ہو سکتا۔`
          : lang === 'bn'
            ? `শেষের মিটার (${endVal}) শুরুর মিটার (${startVal}) এর চেয়ে কম হতে পারে না।`
            : `عداد النهاية (${endVal}) لا يمكن أن يكون أقل من عداد البداية (${startVal}).`;

    setAlertConfig({
      type: 'error',
      title,
      message,
    });
  };

  const handleCheckEndKmDistance = (rawEndKm?: string) => {
    const text = rawEndKm !== undefined ? rawEndKm : endKm;
    if (!text || !text.trim()) return;
    const val = normalizeOdometerKmForBrand(text, vehicleBrandRef?.current);
    const startVal = Number(activeSession?.start_km || 0);
    const isExempt = isOdometerBroken || (startVal === 0 && !activeSession?.start_km_image);
    if (isExempt || isNaN(val) || val <= 0) return;

    if (val <= startVal) {
      showInvalidEndKmError(val, startVal);
      return;
    }

    const dist = val - startVal;
    if (dist > 600 && confirmedHighDistanceRef.current !== dist) {
      setAlertConfig({
        type: 'confirm',
        title: getDistanceAlertTitle(lang),
        message: getDistanceAlertMsg(lang, dist),
        primaryButtonText: getConfirmBtnText(lang, dist),
        secondaryButtonText: getEditBtnText(lang),
        onPrimaryPress: () => {
          confirmedHighDistanceRef.current = dist;
          setAlertConfig(null);
        },
        onSecondaryPress: () => {
          setAlertConfig(null);
        },
      });
    }
  };

  const handleEndShift = async () => {
    if (!employee || !activeSession) return;

    let endVal = normalizeOdometerKmForBrand(endKm, vehicleBrandRef?.current);
    const startVal = Number(activeSession.start_km || 0);
    const isExemptOdometer = isOdometerBroken || (startVal === 0 && !activeSession.start_km_image);

    const assignedApps = parseAssignedApps(
      (activeSession?.employee as any)?.assigned_apps
        ? { ...employee, assigned_apps: (activeSession?.employee as any).assigned_apps }
        : employee
    );
    let countVal = Number(ordersCount) || 0;
    let appOrdersPayload: AppOrderItem[] | undefined;

    if (assignedApps.length > 1) {
      appOrdersPayload = assignedApps.map((a) => ({
        app_type: a.app_type,
        app_id: a.app_id || undefined,
        orders_count: Math.max(0, Number(appOrders[a.app_type]) || 0),
      }));
      countVal = appOrdersPayload.reduce((sum, item) => sum + item.orders_count, 0);
    } else if (assignedApps.length === 1) {
      appOrdersPayload = [
        {
          app_type: assignedApps[0].app_type,
          app_id: assignedApps[0].app_id || undefined,
          orders_count: Math.max(0, countVal),
        },
      ];
    }

    const fuelVal = Number(fuelCost) || 0;
    const distanceVal = isExemptOdometer ? 0 : Math.max(0, endVal - startVal);
    const photoUri = endKmImageRef.current || endKmImage;

    if (!isExemptOdometer) {
      if (!endKm || isNaN(endVal) || endVal <= 0) {
        setAlertConfig({
          type: 'warning',
          title: t.endKmInputLabel,
          message: `${t.startKmLabel}: ${startVal} ${t.km}`,
        });
        return;
      }

      if (endVal <= startVal) {
        showInvalidEndKmError(endVal, startVal);
        return;
      }

      if (distanceVal > 600 && confirmedHighDistanceRef.current !== distanceVal) {
        setAlertConfig({
          type: 'confirm',
          title: getDistanceAlertTitle(lang),
          message: getDistanceAlertMsg(lang, distanceVal),
          primaryButtonText: getConfirmBtnText(lang, distanceVal),
          secondaryButtonText: getEditBtnText(lang),
          onPrimaryPress: () => {
            confirmedHighDistanceRef.current = distanceVal;
            confirmOrProceedOrders(
              endVal,
              distanceVal,
              countVal,
              fuelVal,
              photoUri,
              isExemptOdometer,
              appOrdersPayload
            );
          },
          onSecondaryPress: () => {
            setAlertConfig(null);
          },
        });
        return;
      }

      if (!photoUri) {
        setAlertConfig({
          type: 'warning',
          title: t.endKmPhotoLabel,
          message: t.odometerGuideSub,
        });
        return;
      }
    } else {
      endVal = 0;
    }

    confirmOrProceedOrders(
      endVal,
      distanceVal,
      countVal,
      fuelVal,
      photoUri,
      isExemptOdometer,
      appOrdersPayload
    );
  };

  return {
    handleCheckEndKmDistance,
    handleEndShift,
  };
}
