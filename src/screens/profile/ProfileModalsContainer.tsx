import React from 'react';
import { Animated } from 'react-native';
import { EmployeeProfile, Language, ThemeColors } from '../../types/delegate';
import { ActionAlertBottomSheet, AlertModalConfig } from '../../components/modals/common/ActionAlert';
import { ChangePasswordModal } from '../../components/modals/auth/change-password/ChangePassword';
import { AddPhoneBottomSheet } from '../../components/modals/profile/add-phone/AddPhone';
import { AddLocalizedNameSheet } from '../../components/modals/profile/AddLocalizedName';
import { EditProfileDataSheet } from '../../components/modals/profile/EditProfileData';
import { NotificationSettingsModal } from '../../components/modals/profile/NotificationSettingsModal';
import { UploadIstimaraSheet } from '../../components/modals/fleet/UploadIstimara';
import { ProfileEditFieldMode } from './ProfileEditDataCard';
import { getDisplayNameForLang } from '../../utils/localizedNameHelper';
import { saveCachedUser } from '../../services/api';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { ProfilePhoneSuccessModal } from './ProfilePhoneSuccessModal';

interface ProfileModalsContainerProps {
  currentEmp: EmployeeProfile;
  setCurrentEmp: React.Dispatch<React.SetStateAction<EmployeeProfile>>;
  onUpdateEmployee?: (updated: EmployeeProfile) => void;
  rawActiveBike?: string;
  activeBikeNumber: string;
  setVehicleRegImage: (url: string | null) => void;
  showIstimaraModal: boolean;
  setShowIstimaraModal: (v: boolean) => void;
  editFieldMode: ProfileEditFieldMode | null;
  setEditFieldMode: (m: ProfileEditFieldMode | null) => void;
  showAddNameModal: boolean;
  setShowAddNameModal: (v: boolean) => void;
  showPasswordModal: boolean;
  setShowPasswordModal: (v: boolean) => void;
  showAddPhoneModal: boolean;
  setShowAddPhoneModal: (v: boolean) => void;
  showNotifSettingsModal: boolean;
  setShowNotifSettingsModal: (v: boolean) => void;
  showPhoneSuccessSheet: boolean;
  successSheetTranslateY: Animated.Value;
  triggerPhoneSavedSheet: () => void;
  closePhoneSavedSheet: () => void;
  alertConfig: AlertModalConfig | null;
  setAlertConfig: (c: AlertModalConfig | null) => void;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
}

export const ProfileModalsContainer: React.FC<ProfileModalsContainerProps> = ({
  currentEmp, setCurrentEmp, onUpdateEmployee,
  rawActiveBike, activeBikeNumber, setVehicleRegImage,
  showIstimaraModal, setShowIstimaraModal,
  editFieldMode, setEditFieldMode,
  showAddNameModal, setShowAddNameModal,
  showPasswordModal, setShowPasswordModal,
  showAddPhoneModal, setShowAddPhoneModal,
  showNotifSettingsModal, setShowNotifSettingsModal,
  showPhoneSuccessSheet, successSheetTranslateY, triggerPhoneSavedSheet, closePhoneSavedSheet,
  alertConfig, setAlertConfig,
  lang, colors, isDarkMode, isRTL, t,
}) => (
  <>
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

    <NotificationSettingsModal
      visible={showNotifSettingsModal}
      onClose={() => setShowNotifSettingsModal(false)}
      colors={colors}
      isDarkMode={isDarkMode}
      isRTL={isRTL}
    />
    <ProfilePhoneSuccessModal
      visible={showPhoneSuccessSheet}
      translateY={successSheetTranslateY}
      colors={colors}
      isDarkMode={isDarkMode}
      isRTL={isRTL}
      t={t}
      onClose={closePhoneSavedSheet}
    />

    {Boolean(alertConfig) && (
      <ModuleErrorBoundary moduleName="تنبيهات الملف الشخصي" colors={colors} fallback={null}>
        <ActionAlertBottomSheet
          config={alertConfig}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onClose={() => setAlertConfig(null)}
        />
      </ModuleErrorBoundary>
    )}
  </>
);
