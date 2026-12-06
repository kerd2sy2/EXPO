import { useState, useEffect, useMemo } from 'react';
import { BackHandler, DeviceEventEmitter } from 'react-native';
import { parsePlateComponents, toEnglishDigits } from '@shared/utils/plateUtils';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { targetApi } from '../../services/targetApi';
import { IdentifierPerformance } from '../../types/target';
import {
  AssignedAppsMap,
  DeliveryPlatformKey,
  filterVehiclesByQuery,
  normalizeAndFilterIdentifiers,
  normalizePlatformKey,
  parseAssignedAppsMap,
  resolveSelectedIdentifierInfo,
} from './helpers';

interface UseEditEmployeeFormParams {
  visible: boolean;
  employee: DelegateWithStatus | null;
  vehicles: VehicleItem[];
  allDelegates: DelegateWithStatus[];
  onClose: () => void;
}

export function useEditEmployeeForm({
  visible,
  employee,
  vehicles,
  allDelegates,
  onClose,
}: UseEditEmployeeFormParams) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [jobRole, setJobRole] = useState('DRIVER');
  const [shift, setShift] = useState('morning');
  const [vehicleType, setVehicleType] = useState('motorcycle');
  const [motorcycleNumber, setMotorcycleNumber] = useState('');
  const [keyNumber, setKeyNumber] = useState('');
  const [applicationType, setApplicationType] = useState<DeliveryPlatformKey>('keeta');
  const [assignedAppsMap, setAssignedAppsMap] = useState<AssignedAppsMap>({});
  const [iqamaExpirationDate, setIqamaExpirationDate] = useState('');
  const [licenseExpirationDate, setLicenseExpirationDate] = useState('');
  const [workStatus, setWorkStatus] = useState<'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE'>('ACTIVE');
  const [personalImage, setPersonalImage] = useState('');
  const [nationalIdImage, setNationalIdImage] = useState('');
  const [drivingLicenseImage, setDrivingLicenseImage] = useState('');

  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [lastSetPassword, setLastSetPassword] = useState('');

  const [isPlateModalOpen, setIsPlateModalOpen] = useState(false);
  const [plateSearchText, setPlateSearchText] = useState('');
  const [manualPlateInput, setManualPlateInput] = useState('');

  const [isIdentifierModalOpen, setIsIdentifierModalOpen] = useState(false);
  const [identifierSearchText, setIdentifierSearchText] = useState('');
  const [manualIdInput, setManualIdInput] = useState('');
  const [allIdentifiers, setAllIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [selectedIdentOverride, setSelectedIdentOverride] = useState<{
    name: string;
    code: string;
    imageUrl?: string;
  } | null>(null);
  const [loadingIdentifiers, setLoadingIdentifiers] = useState(false);
  const [modalAppFilter, setModalAppFilter] = useState<string>('ALL');
  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    (async () => {
      try {
        setLoadingIdentifiers(true);
        const list = await targetApi.listIdentifiers();
        if (active && Array.isArray(list)) {
          setAllIdentifiers(list);
        }
      } catch (err) {
        console.warn('[EditEmployeeModal] failed to load identifiers:', err);
      } finally {
        if (active) setLoadingIdentifiers(false);
      }
    })();

    const openPwdSub = DeviceEventEmitter.addListener('AAMS_OPEN_EDIT_EMPLOYEE_PASSWORD', () => {
      setShowPasswordSection(true);
    });
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showPasswordSection) {
        setShowPasswordSection(false);
        return true;
      }
      if (isPlateModalOpen) {
        setIsPlateModalOpen(false);
        return true;
      }
      if (isIdentifierModalOpen) {
        setIsIdentifierModalOpen(false);
        return true;
      }
      onClose();
      return true;
    });
    return () => {
      active = false;
      openPwdSub.remove();
      backSub.remove();
    };
  }, [visible, showPasswordSection, isPlateModalOpen, isIdentifierModalOpen, onClose]);

  useEffect(() => {
    if (!employee) return;
    setName(employee.name || '');
    setPhone(employee.phone || '');
    setNationalId(employee.national_id || '');
    setEmployeeNumber(employee.employee_number || '');
    setJobRole((employee.job_role || (employee as any).role_name || 'DRIVER').toUpperCase());
    setShift(employee.shift || 'morning');
    setVehicleType(employee.vehicle_type || 'motorcycle');
    setMotorcycleNumber(employee.motorcycle_number || '');
    setKeyNumber(employee.key_number || '');
    const parsedMap = parseAssignedAppsMap(
      (employee as any).assigned_apps,
      employee.application_type,
      employee.application_id
    );
    const normApp = normalizePlatformKey(employee.application_type);
    const firstLinked = (Object.keys(parsedMap)[0] as DeliveryPlatformKey | undefined) || 'keeta';
    const initialApp: DeliveryPlatformKey = normApp !== 'unassigned' ? normApp : firstLinked;
    setApplicationType(initialApp);
    setModalAppFilter(initialApp);
    setAssignedAppsMap(parsedMap);
    setSelectedIdentOverride(null);
    setIqamaExpirationDate(employee.iqama_expiration_date || '');
    setLicenseExpirationDate((employee as any).license_expiration_date || '');
    setPersonalImage(employee.personal_image || '');
    setNationalIdImage((employee as any).national_id_image || '');
    setDrivingLicenseImage((employee as any).driving_license_image || '');
    const rawWs = String((employee as any).work_status || 'ACTIVE').toUpperCase();
    setWorkStatus(rawWs === 'SICK_LEAVE' || rawWs === 'DOC_ISSUE' ? rawWs : 'ACTIVE');
    setShowPasswordSection(false);
    setNewPassword('');
    setLastSetPassword('');
    setIsPlateModalOpen(false);
    setPlateSearchText('');
    setManualPlateInput('');
    setIsIdentifierModalOpen(false);
    setIdentifierSearchText('');
    setManualIdInput('');
  }, [employee]);

  useEffect(() => {
    const digits = toEnglishDigits(plateSearchText).replace(/\D/g, '');
    if (!isPlateModalOpen || digits.length < 3) {
      setRemoteVehicles([]);
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      operationsApi.searchVehiclesByPlate(digits).then((l) => {
        if (active) setRemoteVehicles(l);
      });
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [isPlateModalOpen, plateSearchText]);

  const filteredVehicles = useMemo(() => {
    const seen = new Set<string>();
    return filterVehiclesByQuery([...vehicles, ...remoteVehicles], plateSearchText).filter((v) => {
      const k = v.id || v.plate_number.trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [vehicles, remoteVehicles, plateSearchText]);

  const filteredIdentifiers = useMemo(
    () => normalizeAndFilterIdentifiers(allIdentifiers, modalAppFilter, identifierSearchText, allDelegates),
    [allIdentifiers, modalAppFilter, identifierSearchText, allDelegates]
  );

  const plateComponents = useMemo(() => parsePlateComponents(motorcycleNumber || ''), [motorcycleNumber]);
  const applicationId = assignedAppsMap[applicationType] || '';

  const setPlatformIdentifierId = (platform: DeliveryPlatformKey, val: string) => {
    setAssignedAppsMap((prev) => {
      const next = { ...prev };
      if (val.trim()) next[platform] = val.trim();
      else delete next[platform];
      return next;
    });
  };

  const selectedIdentifierInfo = useMemo(
    () => resolveSelectedIdentifierInfo(allIdentifiers, applicationId, selectedIdentOverride),
    [allIdentifiers, applicationId, selectedIdentOverride]
  );

  return {
    name, setName, phone, setPhone, nationalId, setNationalId,
    employeeNumber, setEmployeeNumber, jobRole, setJobRole, shift, setShift,
    vehicleType, setVehicleType, motorcycleNumber, setMotorcycleNumber,
    keyNumber, setKeyNumber, applicationType, setApplicationType,
    assignedAppsMap, setPlatformIdentifierId, iqamaExpirationDate, setIqamaExpirationDate,
    licenseExpirationDate, setLicenseExpirationDate, workStatus, setWorkStatus,
    personalImage, setPersonalImage, nationalIdImage, setNationalIdImage,
    drivingLicenseImage, setDrivingLicenseImage,
    showPasswordSection, setShowPasswordSection, newPassword, setNewPassword,
    lastSetPassword, setLastSetPassword,
    isPlateModalOpen, setIsPlateModalOpen, plateSearchText, setPlateSearchText,
    manualPlateInput, setManualPlateInput,
    isIdentifierModalOpen, setIsIdentifierModalOpen, identifierSearchText, setIdentifierSearchText,
    manualIdInput, setManualIdInput, loadingIdentifiers,
    modalAppFilter, setModalAppFilter, setSelectedIdentOverride,
    filteredVehicles, filteredIdentifiers, plateComponents, applicationId, selectedIdentifierInfo,
  };
}
