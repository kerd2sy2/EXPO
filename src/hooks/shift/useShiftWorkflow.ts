import { useState, useEffect, useRef } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { workApi } from '../../services/shift/work';
import { EmployeeProfile, WorkSession } from '../../types/delegate';

export function useShiftWorkflow(
  employee: EmployeeProfile | null,
  activeSession: WorkSession | null,
  currentTab?: string
) {
  // Shift Inputs (Start)
  const assignedBike = employee?.motorcycle_number?.trim() || '';
  const [enteredMotorcycle, setEnteredMotorcycle] = useState(assignedBike);
  const [startKm, setStartKm] = useState('');
  const [startKmImage, setStartKmImage] = useState<string | null>(null);
  const startKmImageRef = useRef<string | null>(null);
  const [startNotes, setStartNotes] = useState('');
  const [autoKmFetched, setAutoKmFetched] = useState(false);
  const [isOdometerBroken, setIsOdometerBroken] = useState(false);
  const [activeBikeRegistrationImage, setActiveBikeRegistrationImage] = useState<string | null>(null);
  const [needsOilChange, setNeedsOilChange] = useState(false);

  // Plate Photo & OCR State: if employee already has an assigned bike linked by supervisor, mark plate as confirmed by default
  const [startPlateImage, setStartPlateImage] = useState<string | null>(null);
  const startPlateImageRef = useRef<string | null>(null);
  const [isPlateConfirmed, setIsPlateConfirmed] = useState(Boolean(assignedBike));
  const [isScanningPlate, setIsScanningPlate] = useState(false);

  // Synchronize enteredMotorcycle and confirmation whenever employee profile updates (e.g. supervisor linked a bike)
  useEffect(() => {
    if (activeSession) return;
    const currentAssigned = employee?.motorcycle_number?.trim() || '';
    if (currentAssigned) {
      setEnteredMotorcycle(currentAssigned);
      setIsPlateConfirmed(true);
    }
  }, [employee?.motorcycle_number, Boolean(activeSession)]);

  const isTakingPhotoRef = useRef(false);
  const lastFetchedBikeRef = useRef<string>('');
  const bikeFetchSeqRef = useRef(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const forceRefreshKmRef = useRef(false);

  // Re-fetch fresh odometer & oil status whenever user pulls to refresh
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_REFRESH_OIL_STATUS', () => {
      forceRefreshKmRef.current = true;
      setRefreshTick((t) => t + 1);
    });
    return () => sub.remove();
  }, []);

  // Shift Inputs (End)
  const [endKm, setEndKm] = useState('');
  const [endKmImage, setEndKmImage] = useState<string | null>(null);
  const endKmImageRef = useRef<string | null>(null);
  const [ordersCount, setOrdersCount] = useState('');
  const [appOrders, setAppOrders] = useState<Record<string, string>>({});
  const [fuelCost, setFuelCost] = useState('');
  const [endNotes, setEndNotes] = useState('');

  // Auto-fetch last KM and registration photo when motorcycle number is typed (Start Shift)
  useEffect(() => {
    if (activeSession || !employee) return;
    const rawBike = enteredMotorcycle.trim() || employee.motorcycle_number?.trim() || "";
    const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    const bike = rawBike.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`).trim();

    // Reset oil change status immediately when bike input changes so previous bike doesn't stick

    setNeedsOilChange(false);

    if (!bike) {

      lastFetchedBikeRef.current = '';

      setStartKm('');

      setAutoKmFetched(false);

      setIsOdometerBroken(false);

      setActiveBikeRegistrationImage(null);

      return;

    }

    const currentSeq = ++bikeFetchSeqRef.current;
    const shouldForceRefresh = forceRefreshKmRef.current || currentTab === 'shift';
    forceRefreshKmRef.current = false;
    let cancelled = false;

    (async () => {
      try {
        const res = await workApi.getLastKM(employee.id, bike, shouldForceRefresh);
        if (cancelled || bikeFetchSeqRef.current !== currentSeq) return;

        lastFetchedBikeRef.current = bike;

        if (res?.registration_image) {
          setActiveBikeRegistrationImage(res.registration_image);
        } else {
          setActiveBikeRegistrationImage(null);
        }

        setNeedsOilChange(Boolean(res?.needs_oil_change));

        const broken = Boolean(res?.is_odometer_broken) || bike.includes('7569') || bike.includes('8043');
        if (broken) {
          setIsOdometerBroken(true);
          setStartKm("0");
          setAutoKmFetched(false);
        } else {
          setIsOdometerBroken(false);
          if (res && res.last_end_km > 0) {
            setStartKm(String(res.last_end_km));
            setAutoKmFetched(true);
          } else {
            setStartKm("");
            setAutoKmFetched(false);
          }
        }
      } catch (err) {
        if (cancelled || bikeFetchSeqRef.current !== currentSeq) return;
        setIsOdometerBroken(false);
        setNeedsOilChange(false);
        console.log('[useShiftWorkflow] No prior KM found for bike:', bike);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enteredMotorcycle, activeSession, employee?.id, employee?.motorcycle_number, currentTab, refreshTick]);

  // Check broken odometer and registration image for active session (End Shift)
  useEffect(() => {
    if (activeSession && employee) {
      const bike = activeSession.motorcycle_number || employee.motorcycle_number;
      if (bike) {
        workApi
          .getLastKM(employee.id, bike)
          .then((res) => {
            if (res?.is_odometer_broken || (activeSession.start_km === 0 && !activeSession.start_km_image)) {
              setIsOdometerBroken(true);
            } else {
              setIsOdometerBroken(false);
            }
            if (res && res.registration_image) {
              setActiveBikeRegistrationImage(res.registration_image);
            } else {
              setActiveBikeRegistrationImage(null);
            }
          })
          .catch(() => {
            if (activeSession.start_km === 0 && !activeSession.start_km_image) {
              setIsOdometerBroken(true);
            }
            setActiveBikeRegistrationImage(null);
          });
      } else {
        setActiveBikeRegistrationImage(null);
      }
    } else {
      setActiveBikeRegistrationImage(null);
    }
  }, [activeSession?.id, activeSession?.motorcycle_number, employee?.id]);

  const resetStartInputs = () => {
    setStartKm('');
    setStartKmImage(null);
    startKmImageRef.current = null;
    setStartPlateImage(null);
    startPlateImageRef.current = null;
    setIsPlateConfirmed(false);
    setStartNotes('');
    setAutoKmFetched(false);
  };

  const resetEndInputs = () => {
    setEndKm('');
    setEndKmImage(null);
    endKmImageRef.current = null;
    setOrdersCount('');
    setAppOrders({});
    setFuelCost('');
    setEndNotes('');
  };

  return {
    // Start Inputs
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
    isScanningPlate,
    setIsScanningPlate,
    startNotes,
    setStartNotes,
    autoKmFetched,
    setAutoKmFetched,
    isOdometerBroken,
    setIsOdometerBroken,
    activeBikeRegistrationImage,
    setActiveBikeRegistrationImage,
    needsOilChange,
    setNeedsOilChange,
    isTakingPhotoRef,
    resetStartInputs,
    // End Inputs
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
    resetEndInputs,
  };
}
