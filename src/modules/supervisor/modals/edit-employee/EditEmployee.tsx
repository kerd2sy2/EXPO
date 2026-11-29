import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  BackHandler,
  DeviceEventEmitter,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { parsePlateComponents, toEnglishDigits } from '@shared/utils/plateUtils';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { targetApi } from '../../../../services/core/targetApi';
import { IdentifierPerformance } from '../../../../types/target';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import {
  AssignedAppsMap,
  buildEmployeeUpdatePayload,
  DeliveryPlatformKey,
  filterVehiclesByQuery,
  normalizeAndFilterIdentifiers,
  normalizePlatformKey,
  parseAssignedAppsMap,
  resolveSelectedIdentifierInfo,
  toBackendAppName,
} from './helpers';
import {
  EmployeeDocKind,
  pickAndUploadEmployeeDoc,
  pickContactPhoneNumber,
} from './mediaHelpers';
import { editEmployeeStyles as styles } from './styles';
import { EmployeeEditFormBody } from './FormBody';
import { EmployeePlatePickerOverlay } from './PlatePickerOverlay';
import { EmployeeIdentifierPickerOverlay } from './IdentifierPickerOverlay';
import { EmployeePasswordModal } from './PasswordModal';

export interface EditEmployeeModalProps {
  visible: boolean;
  employee: DelegateWithStatus | null;
  vehicles: VehicleItem[];
  allDelegates?: DelegateWithStatus[];
  onClose: () => void;
  onSuccess: (updatedEmp?: any) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onScroll?: (event: any) => void;
}

/** Full-screen inline page for editing a delegate's profile, vehicle, platform ID, and password. */
export const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  visible,
  employee,
  vehicles,
  allDelegates = [],
  onClose,
  onSuccess,
  colors,
  isDarkMode,
  isRTL,
  onScroll,
}) => {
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
  const [scanningDoc, setScanningDoc] = useState<'iqama' | 'license' | 'personal' | null>(null);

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
  const [selectedIdentOverride, setSelectedIdentOverride] = useState<{ name: string; code: string; imageUrl?: string } | null>(null);
  const [loadingIdentifiers, setLoadingIdentifiers] = useState(false);
  const [modalAppFilter, setModalAppFilter] = useState<string>('ALL');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadIdentifiers = async () => {
    try {
      setLoadingIdentifiers(true);
      const list = await targetApi.listIdentifiers();
      if (Array.isArray(list)) {
        setAllIdentifiers(list);
      }
    } catch (err) {
      console.warn('[EditEmployeeModal] failed to load identifiers:', err);
    } finally {
      setLoadingIdentifiers(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    loadIdentifiers();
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
      openPwdSub.remove();
      backSub.remove();
    };
  }, [visible, showPasswordSection, isPlateModalOpen, isIdentifierModalOpen, onClose]);

  useEffect(() => {
    if (employee) {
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
      setScanningDoc(null);
      const rawWs = String((employee as any).work_status || 'ACTIVE').toUpperCase();
      setWorkStatus(rawWs === 'SICK_LEAVE' || rawWs === 'DOC_ISSUE' ? rawWs : 'ACTIVE');
      setShowPasswordSection(false);
      setNewPassword('');
      setLastSetPassword('');
      setErrorMsg('');
      setIsPlateModalOpen(false);
      setPlateSearchText('');
      setManualPlateInput('');
      setIsIdentifierModalOpen(false);
      setIdentifierSearchText('');
      setManualIdInput('');
    }
  }, [employee]);

  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);
  useEffect(() => {
    const digits = toEnglishDigits(plateSearchText).replace(/\D/g, '');
    if (!isPlateModalOpen || digits.length < 3) { setRemoteVehicles([]); return; }
    let active = true;
    const t = setTimeout(() => { operationsApi.searchVehiclesByPlate(digits).then((l) => { if (active) setRemoteVehicles(l); }); }, 200);
    return () => { active = false; clearTimeout(t); };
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
      if (val.trim()) {
        next[platform] = val.trim();
      } else {
        delete next[platform];
      }
      return next;
    });
  };

  const selectedIdentifierInfo = useMemo(
    () => resolveSelectedIdentifierInfo(allIdentifiers, applicationId, selectedIdentOverride),
    [allIdentifiers, applicationId, selectedIdentOverride]
  );

  const handlePickContactPhone = async () => {
    const picked = await pickContactPhoneNumber();
    if (picked) setPhone(picked);
  };

  const handlePickDocumentImage = async (kind: EmployeeDocKind, fromCamera: boolean) => {
    try {
      setScanningDoc(kind);
      const result = await pickAndUploadEmployeeDoc(kind, fromCamera);
      if (!result) return;

      if (kind === 'personal') {
        setPersonalImage(result.uploadedUrl);
      } else if (kind === 'iqama') {
        setNationalIdImage(result.uploadedUrl);
        if (result.iqamaExpirationDate) setIqamaExpirationDate(result.iqamaExpirationDate);
        if (result.nationalId && !nationalId.trim()) setNationalId(result.nationalId);
      } else if (kind === 'license') {
        setDrivingLicenseImage(result.uploadedUrl);
        if (result.licenseExpirationDate) setLicenseExpirationDate(result.licenseExpirationDate);
      }
    } catch (err: any) {
      showBottomAlert({ type: 'error', title: 'تعذر الرفع', message: err?.message || 'حدث خطأ أثناء رفع الصورة.' });
    } finally {
      setScanningDoc(null);
    }
  };

  const handleSave = async () => {
    if (!employee?.id) return;
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('يرجى إدخال اسم الموظف');
      showBottomAlert({ type: 'warning', title: 'بيانات ناقصة', message: 'يرجى إدخال اسم الموظف قبل الحفظ.' });
      return;
    }
    if (!nationalId.trim()) {
      setErrorMsg('يرجى إدخال رقم الهوية أو الإقامة');
      showBottomAlert({ type: 'warning', title: 'بيانات ناقصة', message: 'يرجى إدخال رقم الهوية أو الإقامة.' });
      return;
    }
    if (showPasswordSection && newPassword.trim() && newPassword.trim().length < 4) {
      showBottomAlert({ type: 'warning', title: 'تنبيه كلمة المرور', message: 'كلمة المرور الجديدة يجب ألا تقل عن 4 خانات.' });
      return;
    }

    try {
      setSaving(true);
      const payload = buildEmployeeUpdatePayload({
        name,
        phone,
        nationalId,
        employeeNumber,
        jobRole,
        shift,
        vehicleType,
        motorcycleNumber,
        keyNumber,
        applicationType,
        assignedAppsMap,
        iqamaExpirationDate,
        licenseExpirationDate,
        workStatus,
        personalImage,
        nationalIdImage,
        drivingLicenseImage,
      });

      const res = await supervisorApi.updateEmployee(employee.id, payload);

      onSuccess(res?.data || { ...employee, ...payload });
      onClose();
      setTimeout(() => {
        showBottomAlert({ type: 'success', title: 'تم الحفظ بنجاح', message: `تم تحديث بيانات الموظف (${name.trim()}) بنجاح.` });
      }, 150);
    } catch (err: any) {
      const msg = err?.message || 'حدث خطأ أثناء حفظ التعديلات';
      setErrorMsg(msg);
      showBottomAlert({ type: 'error', title: 'فشل الحفظ', message: msg });
    } finally {
      setSaving(false);
    }
  };

  if (!visible || !employee) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 10, backgroundColor: colors.bg }]}>
      <SafeAreaView style={[styles.pageContainer, { backgroundColor: colors.bg }]} edges={['bottom']}>
        <StatusBar barStyle="light-content" />

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ModuleErrorBoundary moduleName="EmployeeEditFormBody" colors={colors}>
            <EmployeeEditFormBody
              onScroll={onScroll}
              errorMsg={errorMsg}
              name={name}
              setName={setName}
              personalImage={personalImage}
              onPickPersonalImage={() => handlePickDocumentImage('personal', false)}
              phone={phone}
              setPhone={setPhone}
              onPickContactPhone={handlePickContactPhone}
              nationalId={nationalId}
              setNationalId={setNationalId}
              employeeNumber={employeeNumber}
              setEmployeeNumber={setEmployeeNumber}
              iqamaExpirationDate={iqamaExpirationDate}
              setIqamaExpirationDate={setIqamaExpirationDate}
              licenseExpirationDate={licenseExpirationDate}
              setLicenseExpirationDate={setLicenseExpirationDate}
              nationalIdImage={nationalIdImage}
              drivingLicenseImage={drivingLicenseImage}
              scanningDoc={scanningDoc}
              onPickDoc={(kind, fromCamera) => handlePickDocumentImage(kind, fromCamera)}
              workStatus={workStatus}
              setWorkStatus={setWorkStatus}
              jobRole={jobRole}
              setJobRole={setJobRole}
              shift={shift}
              setShift={setShift}
              vehicleType={vehicleType}
              setVehicleType={setVehicleType}
              motorcycleNumber={motorcycleNumber}
              setMotorcycleNumber={setMotorcycleNumber}
              keyNumber={keyNumber}
              setKeyNumber={setKeyNumber}
              plateComponents={plateComponents}
              onOpenPlatePicker={() => {
                setPlateSearchText('');
                setManualPlateInput(motorcycleNumber || '');
                setIsPlateModalOpen(true);
              }}
              applicationType={applicationType}
              assignedAppsMap={assignedAppsMap}
              onSelectDeliveryApp={(key) => {
                const pk = key as DeliveryPlatformKey;
                setApplicationType(pk);
                setModalAppFilter(pk);
              }}
              applicationId={applicationId}
              setApplicationId={(v) => {
                setPlatformIdentifierId(applicationType, v);
                if (!v) setSelectedIdentOverride(null);
              }}
              selectedIdentifierInfo={selectedIdentifierInfo}
              onOpenIdentifierPicker={() => {
                setIdentifierSearchText('');
                setManualIdInput(applicationId || '');
                setModalAppFilter(applicationType);
                setIsIdentifierModalOpen(true);
              }}
              showPasswordSection={showPasswordSection}
              setShowPasswordSection={setShowPasswordSection}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              lastSetPassword={lastSetPassword}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
            />
          </ModuleErrorBoundary>

          <View style={[styles.pageFooter, { backgroundColor: colors.card, borderTopColor: colors.border, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderColor: colors.border }]}
              onPress={onClose}
              disabled={saving}
              activeOpacity={0.75}
            >
              <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>رجوع</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <View style={[styles.saveBtnRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
                  <Text style={styles.saveBtnText}>حفظ التعديلات</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        <EmployeePasswordModal
          visible={showPasswordSection}
          employeeId={employee.id}
          employeeName={name || employee.name || ''}
          onClose={() => setShowPasswordSection(false)}
          onPasswordSaved={(savedPass) => setLastSetPassword(savedPass)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />

        <EmployeePlatePickerOverlay
          visible={isPlateModalOpen}
          vehicles={filteredVehicles}
          motorcycleNumber={motorcycleNumber}
          plateSearchText={plateSearchText}
          manualPlateInput={manualPlateInput}
          onChangeSearch={setPlateSearchText}
          onChangeManual={setManualPlateInput}
          onSelectVehicle={(v) => {
            setMotorcycleNumber(v.plate_number);
            if (v.key_number) setKeyNumber(toEnglishDigits(v.key_number));
            setIsPlateModalOpen(false);
          }}
          onApplyManual={(plate) => {
            setMotorcycleNumber(plate);
            setIsPlateModalOpen(false);
          }}
          onClose={() => setIsPlateModalOpen(false)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />

        <EmployeeIdentifierPickerOverlay
          visible={isIdentifierModalOpen}
          loadingIdentifiers={loadingIdentifiers}
          filteredIdentifiers={filteredIdentifiers}
          applicationId={applicationId}
          modalAppFilter={modalAppFilter}
          identifierSearchText={identifierSearchText}
          manualIdInput={manualIdInput}
          onChangeAppFilter={setModalAppFilter}
          onChangeSearch={setIdentifierSearchText}
          onChangeManual={setManualIdInput}
          onSelectIdentifier={(item) => {
            const val = item.code || item.driverName;
            setPlatformIdentifierId(item.appKey, val);
            setApplicationType(item.appKey);
            setSelectedIdentOverride({
              name: item.driverName || item.code,
              code: item.code || val,
              imageUrl: item.imageUrl,
            });
            setIsIdentifierModalOpen(false);
          }}
          onApplyManual={() => setIsIdentifierModalOpen(false)}
          onClose={() => setIsIdentifierModalOpen(false)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      </SafeAreaView>
    </View>
  );
};
