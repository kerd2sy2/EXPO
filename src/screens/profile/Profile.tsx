import React, { useState, useRef, useEffect } from 'react';
import { View, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import * as ImagePicker from 'expo-image-picker';
import { EmployeeProfile, WorkSession, Language, ThemeColors, PreviewPhotoData } from '../../types/delegate';
import { ActionAlertBottomSheet, AlertModalConfig } from '../../components/modals/common/ActionAlert';
import { ChangePasswordModal } from '../../components/modals/auth/change-password/ChangePassword';
import { AddPhoneBottomSheet } from '../../components/modals/profile/add-phone/AddPhone';
import { AddLocalizedNameSheet } from '../../components/modals/profile/AddLocalizedName';
import { EditProfileDataSheet } from '../../components/modals/profile/EditProfileData';
import { NotificationSettingsModal } from '../../components/modals/profile/NotificationSettingsModal';
import { UploadIstimaraSheet, isIstimaraSnoozed } from '../../components/modals/fleet/UploadIstimara';
import { ProfileEditDataCard, ProfileEditFieldMode } from './ProfileEditDataCard';
import { getDisplayNameForLang } from '../../utils/localizedNameHelper';
import { fetchCurrentUserProfile, formatImageUrl, saveCachedUser, updateMyProfileApi, uploadProfileMediaApi } from '../../services/api';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { formatBikePlateForDisplay } from '../../utils/plateUtils';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { workApi } from '../../services/shift/work';
import {
  isBiometricEnabled,
  setBiometricEnabled,
  saveLastCredentialsForBiometrics,
  getStoredToken,
  loadStoredToken,
} from '../../services/api';
import { profileScreenStyles as styles } from './profileScreenStyles';
import { ProfileDocumentsDeck } from './ProfileDocumentsDeck';
import { ProfileSettingsCard } from './ProfileSettingsCard';
import { ProfilePhoneSuccessModal } from './ProfilePhoneSuccessModal';
import { ProfilePortalSwitcherCard } from '../../components/navigation/ProfilePortalSwitcherCard';
import { UserModuleType } from '../../guards/RoleRouter';

interface ProfileScreenProps {
  employee: EmployeeProfile;
  activeSession?: WorkSession | null;
  activeBikeRegistrationImage?: string | null;
  empPhotoUrl: string | null;
  lang: Language;
  onOpenQrModal: () => void;
  onOpenLangModal: () => void;
  onToggleTheme?: () => void;
  onCheckForUpdates: () => void;
  onOpenDiagnostics?: () => void;
  setParentScrollEnabled?: (enabled: boolean) => void;
  onLogout: () => void;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  onUpdateEmployee?: (updated: EmployeeProfile) => void;
  activeModule?: UserModuleType;
  onSelectModule?: (mod: UserModuleType) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = React.memo(({
  employee,
  activeSession,
  activeBikeRegistrationImage,
  empPhotoUrl,
  lang,
  onOpenQrModal,
  onOpenLangModal,
  onToggleTheme,
  onCheckForUpdates,
  onOpenDiagnostics,
  setParentScrollEnabled,
  onLogout,
  onPreviewPhoto,
  onUpdateEmployee,
  activeModule,
  onSelectModule,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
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
          const fallback = activeBikeRegistrationImage || currentEmp.vehicle_registration_image || null;
          setVehicleRegImage(fallback);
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

  const [alertConfig, setAlertConfig] = useState<AlertModalConfig | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showNotifSettingsModal, setShowNotifSettingsModal] = useState(false);
  const [showPhoneSuccessSheet, setShowPhoneSuccessSheet] = useState(false);
  const successSheetTranslateY = useRef(new Animated.Value(350)).current;
  const successSheetTimerRef = useRef<any>(null);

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

  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsOn, setBiometricsOn] = useState(false);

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

  const handleToggleBiometrics = async (val: boolean) => {
    if (val) {
      try {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage:
            t.biometricConfirmTitle ||
            (isRTL ? 'تأكيد البصمة لتفعيل الدخول السريع' : 'Confirm Biometrics to Enable'),
          cancelLabel: t.cancelBtn || (isRTL ? 'إلغاء' : 'Cancel'),
          disableDeviceFallback: false,
        });
        if (result.success) {
          const token = getStoredToken() || (await loadStoredToken());
          if (token && employee?.national_id) {
            const empAny = employee as any;
          const bioId = employee.national_id || empAny.username || employee.phone || empAny.email || employee.id;
          await saveLastCredentialsForBiometrics(bioId, token, employee);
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

  const rawActiveBike = activeSession?.motorcycle_number || currentEmp.motorcycle_number;
  const activeBikeNumber = formatBikePlateForDisplay(rawActiveBike, lang);
  const currentVehicleRegImage =
    vehicleRegImage || activeBikeRegistrationImage || currentEmp.vehicle_registration_image;

  const rawPhone = (
    currentEmp.phone ||
    (currentEmp as any).phone_number ||
    (currentEmp as any).mobile ||
    ''
  ).trim();
  const hasPhone = Boolean(rawPhone && rawPhone !== '' && rawPhone !== '—');

  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);

  const handleAvatarTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 600) {
      tapCountRef.current += 1;
      if (tapCountRef.current >= 3) {
        tapCountRef.current = 0;
        onOpenDiagnostics?.();
      }
    } else {
      tapCountRef.current = 1;
    }
    lastTapRef.current = now;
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

  const resolvedAvatarUrl = localAvatarUri || formatImageUrl(currentEmp.personal_image) || empPhotoUrl;

  return (
    <View style={styles.tabContainer}>
      <ProfileIdentityCard
        employee={currentEmp}
        empPhotoUrl={resolvedAvatarUrl}
        uploadingPhoto={uploadingPhoto}
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onAvatarTap={handleAvatarTap}
        onChangePhoto={handleChangeAvatar}
        onOpenAddName={() => setShowAddNameModal(true)}
      />

      <ProfileEditDataCard
        employee={currentEmp}
        rawPhone={rawPhone}
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onEditField={(mode) => setEditFieldMode(mode)}
      />

      <ProfileDocumentsDeck
        employee={currentEmp}
        activeBikeNumber={activeBikeNumber}
        currentVehicleRegImage={currentVehicleRegImage}
        lang={lang}
        colors={colors}
        isRTL={isRTL}
        t={t}
        setParentScrollEnabled={setParentScrollEnabled}
        onPreviewPhoto={onPreviewPhoto}
        onPressUploadIstimara={rawActiveBike ? () => setShowIstimaraModal(true) : undefined}
      />

      {activeModule && onSelectModule && (
        <ProfilePortalSwitcherCard
          employee={currentEmp}
          activeModule={activeModule}
          onSelectModule={onSelectModule}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      )}

      <ProfileSettingsCard
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        t={t}
        biometricsAvailable={biometricsAvailable}
        biometricsOn={biometricsOn}
        onOpenLangModal={onOpenLangModal}
        onToggleTheme={onToggleTheme}
        onToggleBiometrics={handleToggleBiometrics}
        onOpenNotificationSettings={activeModule === 'supervisor' ? () => setShowNotifSettingsModal(true) : undefined}
        onOpenPasswordModal={() => setShowPasswordModal(true)}
        onCheckForUpdates={onCheckForUpdates}
        onLogout={onLogout}
      />

      {showIstimaraModal && Boolean(rawActiveBike) && (
        <UploadIstimaraSheet
          visible={showIstimaraModal}
          employeeId={currentEmp.id}
          bikePlateDisplay={activeBikeNumber}
          rawBikePlate={rawActiveBike || ''}
          lang={lang}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onClose={() => setShowIstimaraModal(false)}
          onSaved={async (regUrl) => {
            setVehicleRegImage(regUrl);
            const updated: EmployeeProfile = { ...currentEmp, vehicle_registration_image: regUrl };
            setCurrentEmp(updated);
            await saveCachedUser(updated);
            onUpdateEmployee?.(updated);
          }}
        />
      )}

      {editFieldMode && (
        <EditProfileDataSheet
          visible={Boolean(editFieldMode)}
          mode={editFieldMode}
          employee={currentEmp}
          lang={lang}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onClose={() => setEditFieldMode(null)}
          onSaved={async (updated) => {
            setCurrentEmp(updated);
            await saveCachedUser(updated);
            onUpdateEmployee?.(updated);
          }}
        />
      )}

      {showAddNameModal && (
        <AddLocalizedNameSheet
          visible={showAddNameModal}
          lang={lang}
          initialName={getDisplayNameForLang(currentEmp, lang)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onClose={() => setShowAddNameModal(false)}
          onSaved={async (updatedJson) => {
            const updated = { ...currentEmp, localized_names: updatedJson };
            setCurrentEmp(updated);
            await saveCachedUser(updated);
            onUpdateEmployee?.(updated);
          }}
        />
      )}

      {showPasswordModal && (
        <ModuleErrorBoundary moduleName="تغيير كلمة المرور" colors={colors} fallback={null}>
          <ChangePasswordModal
            visible={showPasswordModal}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
            onClose={() => setShowPasswordModal(false)}
            onSuccess={() => {
              setShowPasswordModal(false);
              setAlertConfig({
                type: 'success',
                title: t.passwordChangedSuccess,
                message: isRTL
                  ? 'تم تحديث كلمة المرور الخاصة بك بنجاح، يمكنك استخدامها في المرات القادمة.'
                  : 'Your account password has been updated successfully.',
                primaryButtonText: t.okBtn || 'حسناً',
                onPrimaryPress: () => setAlertConfig(null),
              });
            }}
          />
        </ModuleErrorBoundary>
      )}

      {showAddPhoneModal && (
        <ModuleErrorBoundary moduleName="إضافة رقم الهاتف" colors={colors} fallback={null}>
          <AddPhoneBottomSheet
            visible={showAddPhoneModal}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
            onClose={() => setShowAddPhoneModal(false)}
            onSuccess={(newPhone, updatedEmp) => {
              setShowAddPhoneModal(false);
              const updated: EmployeeProfile = updatedEmp || { ...currentEmp, phone: newPhone };
              setCurrentEmp(updated);
              onUpdateEmployee?.(updated);
              triggerPhoneSavedSheet();
            }}
          />
        </ModuleErrorBoundary>
      )}

      <NotificationSettingsModal visible={showNotifSettingsModal} onClose={() => setShowNotifSettingsModal(false)} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />
      <ProfilePhoneSuccessModal visible={showPhoneSuccessSheet} translateY={successSheetTranslateY} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} t={t} onClose={closePhoneSavedSheet} />

      {Boolean(alertConfig) && (
        <ModuleErrorBoundary moduleName="تنبيهات الملف الشخصي" colors={colors} fallback={null}>
          <ActionAlertBottomSheet config={alertConfig} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} onClose={() => setAlertConfig(null)} />
        </ModuleErrorBoundary>
      )}
    </View>
  );
});
