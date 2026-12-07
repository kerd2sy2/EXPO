import { useState, useRef, useEffect } from 'react';
import { Animated } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as ImagePicker from 'expo-image-picker';
import { EmployeeProfile, WorkSession } from '../../types/delegate';
import { AlertModalConfig } from '../../components/modals/common/ActionAlert';
import { isIstimaraSnoozed } from '../../components/modals/fleet/UploadIstimara';
import { ProfileEditFieldMode } from './ProfileEditDataCard';
import {
  fetchCurrentUserProfile,
  saveCachedUser,
  updateMyProfileApi,
  uploadProfileMediaApi,
  isBiometricEnabled,
  setBiometricEnabled,
  saveLastCredentialsForBiometrics,
  getStoredToken,
  getStoredRefreshToken,
  loadStoredToken,
  loadStoredRefreshToken,
} from '../../services/api';
import { authenticateBiometricOnce } from '../../hooks/auth/biometricGuard';
import { workApi } from '../../services/shift/work';

interface UseProfileActionsParams {
  employee: EmployeeProfile;
  activeSession?: WorkSession | null;
  activeBikeRegistrationImage?: string | null;
  onUpdateEmployee?: (updated: EmployeeProfile) => void;
  isRTL: boolean;
  t: any;
}

export function useProfileActions({
  employee,
  activeSession,
  activeBikeRegistrationImage,
  onUpdateEmployee,
  isRTL,
  t,
}: UseProfileActionsParams) {
  const [currentEmp, setCurrentEmp] = useState<EmployeeProfile>(employee);
  const [showAddPhoneModal, setShowAddPhoneModal] = useState(false);
  const [showAddNameModal, setShowAddNameModal] = useState(false);
  const [editFieldMode, setEditFieldMode] = useState<ProfileEditFieldMode | null>(null);
  const [showIstimaraModal, setShowIstimaraModal] = useState(false);
  const istimaraPromptedRef = useRef(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null);
  const [vehicleRegImage, setVehicleRegImage] = useState<string | null>(
    activeBikeRegistrationImage || currentEmp.vehicle_registration_image || null
  );

  const [alertConfig, setAlertConfig] = useState<AlertModalConfig | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showNotifSettingsModal, setShowNotifSettingsModal] = useState(false);
  const [showPhoneSuccessSheet, setShowPhoneSuccessSheet] = useState(false);
  const successSheetTranslateY = useRef(new Animated.Value(350)).current;
  const successSheetTimerRef = useRef<any>(null);

  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsOn, setBiometricsOn] = useState(false);

  useEffect(() => {
    const bike = activeSession?.motorcycle_number || currentEmp.motorcycle_number;
    if (bike && currentEmp.id) {
      workApi
        .getLastKM(currentEmp.id, bike)
        .then((res) => {
          const freshReg = (res?.registration_image || '').trim();
          if (freshReg) {
            setVehicleRegImage(freshReg);
          } else {
            setVehicleRegImage(null);
            if (!istimaraPromptedRef.current) {
              istimaraPromptedRef.current = true;
              isIstimaraSnoozed(currentEmp.id, bike).then((snoozed) => {
                if (!snoozed) setShowIstimaraModal(true);
              });
            }
          }
        })
        .catch(() => {
          setVehicleRegImage(activeBikeRegistrationImage || currentEmp.vehicle_registration_image || null);
        });
      return;
    }
    setVehicleRegImage(activeBikeRegistrationImage || currentEmp.vehicle_registration_image || null);
  }, [
    activeBikeRegistrationImage,
    currentEmp.vehicle_registration_image,
    currentEmp.motorcycle_number,
    activeSession?.motorcycle_number,
    currentEmp.id,
  ]);

  useEffect(() => {
    setCurrentEmp(employee);
  }, [employee]);

  useEffect(() => {
    let mounted = true;
    fetchCurrentUserProfile()
      .then((fresh) => {
        if (!mounted || !fresh) return;
        const merged: EmployeeProfile = {
          ...employee,
          ...fresh,
          nationality: fresh.nationality ?? employee.nationality,
          date_of_birth: fresh.date_of_birth ?? employee.date_of_birth,
          iqama_expiration_date: fresh.iqama_expiration_date ?? employee.iqama_expiration_date,
          license_expiration_date: fresh.license_expiration_date ?? employee.license_expiration_date,
          localized_names: fresh.localized_names ?? employee.localized_names,
          national_id_image: fresh.national_id_image || employee.national_id_image,
          driving_license_image: fresh.driving_license_image || employee.driving_license_image,
          personal_image: fresh.personal_image || employee.personal_image,
        };
        setCurrentEmp(merged);
        saveCachedUser(merged).catch(() => {});
        onUpdateEmployee?.(merged);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [employee.id]);

  useEffect(() => {
    const checkBio = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        if (hasHardware && isEnrolled) {
          setBiometricsAvailable(true);
          const enabled = await isBiometricEnabled();
          setBiometricsOn(enabled);
        }
      } catch (e) {
        console.log('Biometric check error in Profile:', e);
      }
    };
    checkBio();
  }, []);

  const closePhoneSavedSheet = () => {
    if (successSheetTimerRef.current) clearTimeout(successSheetTimerRef.current);
    Animated.timing(successSheetTranslateY, {
      toValue: 350,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setShowPhoneSuccessSheet(false);
    });
  };

  const triggerPhoneSavedSheet = () => {
    setShowPhoneSuccessSheet(true);
    Animated.spring(successSheetTranslateY, {
      toValue: 0,
      bounciness: 4,
      speed: 14,
      useNativeDriver: true,
    }).start();

    if (successSheetTimerRef.current) clearTimeout(successSheetTimerRef.current);
    successSheetTimerRef.current = setTimeout(() => {
      closePhoneSavedSheet();
    }, 3500);
  };

  const handleToggleBiometrics = async (val: boolean) => {
    if (val) {
      try {
        const result = await authenticateBiometricOnce({
          promptMessage:
            t.biometricConfirmTitle ||
            (isRTL ? 'تأكيد البصمة لتفعيل الدخول السريع' : 'Confirm Biometrics to Enable'),
          cancelLabel: t.cancelBtn || (isRTL ? 'إلغاء' : 'Cancel'),
          disableDeviceFallback: false,
        });
        if (result.success) {
          const token = getStoredToken() || (await loadStoredToken());
          const refreshToken = getStoredRefreshToken() || (await loadStoredRefreshToken()) || token || undefined;
          if (token && employee) {
            const empAny = employee as any;
            const bioId = String(
              employee.national_id || empAny.username || employee.phone || empAny.email || employee.id || 'user'
            );
            await saveLastCredentialsForBiometrics(bioId, token, employee, refreshToken);
          }
          await setBiometricEnabled(true);
          setBiometricsOn(true);
          setAlertConfig({
            type: 'info',
            title: t.biometricEnabledTitle || (isRTL ? 'تم التفعيل بنجاح' : 'Enabled Successfully'),
            message:
              t.biometricEnabledMsg ||
              (isRTL
                ? 'تم تفعيل الدخول بالبصمة بنجاح لهذا الجهاز.'
                : 'Biometric login has been activated on this device.'),
            primaryButtonText: t.okBtn || (isRTL ? 'حسناً' : 'OK'),
          });
        }
      } catch (e) {
        console.log('Biometric activation error:', e);
      }
    } else {
      await setBiometricEnabled(false);
      setBiometricsOn(false);
    }
  };

  const handleChangeAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') return;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.82,
      });
      if (picked.canceled || !picked.assets?.[0]?.uri) return;
      const pickedUri = picked.assets[0].uri;
      setLocalAvatarUri(pickedUri);
      setUploadingPhoto(true);
      const uploadedUrl = await uploadProfileMediaApi(pickedUri, 'personal');
      if (!uploadedUrl) throw new Error('تعذر رفع الصورة');
      const res = await updateMyProfileApi({ personal_image: uploadedUrl });
      const updated: EmployeeProfile = {
        ...currentEmp,
        ...(res?.employee || {}),
        personal_image: uploadedUrl,
      };
      setCurrentEmp(updated);
      await saveCachedUser(updated);
      onUpdateEmployee?.(updated);
      setLocalAvatarUri(null);
    } catch (err: any) {
      setLocalAvatarUri(null);
      setAlertConfig({
        type: 'error',
        title: isRTL ? 'فشل تحديث الصورة' : 'Photo Update Failed',
        message: err?.message || (isRTL ? 'تعذر تحديث الصورة الشخصية، حاول مرة أخرى.' : 'Could not update profile photo.'),
        primaryButtonText: t.okBtn || (isRTL ? 'حسناً' : 'OK'),
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  return {
    currentEmp, setCurrentEmp,
    showAddPhoneModal, setShowAddPhoneModal,
    showAddNameModal, setShowAddNameModal,
    editFieldMode, setEditFieldMode,
    showIstimaraModal, setShowIstimaraModal,
    uploadingPhoto, localAvatarUri,
    vehicleRegImage, setVehicleRegImage,
    alertConfig, setAlertConfig,
    showPasswordModal, setShowPasswordModal,
    showNotifSettingsModal, setShowNotifSettingsModal,
    showPhoneSuccessSheet, successSheetTranslateY,
    triggerPhoneSavedSheet, closePhoneSavedSheet,
    biometricsAvailable, biometricsOn,
    handleToggleBiometrics, handleChangeAvatar,
  };
}
