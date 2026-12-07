import React from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { EmployeeProfile, WorkSession, Language, ThemeColors, PreviewPhotoData } from '../../types/delegate';
import { ProfileGroceryCard } from '../../features/grocery/ProfileGroceryCard';
import { ProfileEditDataCard } from './ProfileEditDataCard';
import { formatImageUrl } from '../../services/api';
import { formatBikePlateForDisplay } from '@shared/utils/plateUtils';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { profileScreenStyles as styles } from './profileScreenStyles';
import { ProfileDocumentsDeck } from './ProfileDocumentsDeck';
import { ProfileSettingsCard } from './ProfileSettingsCard';
import { ProfilePortalSwitcherCard } from '../../components/navigation/ProfilePortalSwitcherCard';
import { UserModuleType } from '../../guards/RoleRouter';
import { useProfileActions } from './useProfileActions';
import { ProfileModalsContainer } from './ProfileModalsContainer';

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
  onOpenLangModal,
  onToggleTheme,
  onCheckForUpdates,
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
  const actions = useProfileActions({
    employee,
    activeSession,
    activeBikeRegistrationImage,
    onUpdateEmployee,
    isRTL,
    t,
  });

  const { currentEmp } = actions;
  const rawActiveBike = activeSession?.motorcycle_number || currentEmp.motorcycle_number;
  const activeBikeNumber = formatBikePlateForDisplay(rawActiveBike, lang);
  const currentVehicleRegImage =
    actions.vehicleRegImage || activeBikeRegistrationImage || currentEmp.vehicle_registration_image;
  const rawPhone = (
    currentEmp.phone ||
    (currentEmp as any).phone_number ||
    (currentEmp as any).mobile ||
    ''
  ).trim();
  const resolvedAvatarUrl = actions.localAvatarUri || formatImageUrl(currentEmp.personal_image) || empPhotoUrl;

  return (
    <View style={styles.tabContainer}>
      <ProfileIdentityCard
        employee={currentEmp}
        empPhotoUrl={resolvedAvatarUrl}
        uploadingPhoto={actions.uploadingPhoto}
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onChangePhoto={actions.handleChangeAvatar}
        onOpenAddName={() => actions.setShowAddNameModal(true)}
      />

      <ProfileEditDataCard
        employee={currentEmp}
        rawPhone={rawPhone}
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onEditField={(mode) => actions.setEditFieldMode(mode)}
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
        onPressUploadIstimara={rawActiveBike ? () => actions.setShowIstimaraModal(true) : undefined}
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

      <ProfileGroceryCard
        employee={currentEmp}
        colors={colors}
        isDarkMode={isDarkMode}
        onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_GROCERY')}
      />

      <ProfileSettingsCard
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        t={t}
        biometricsAvailable={actions.biometricsAvailable}
        biometricsOn={actions.biometricsOn}
        onOpenLangModal={onOpenLangModal}
        onToggleTheme={onToggleTheme}
        onToggleBiometrics={actions.handleToggleBiometrics}
        onOpenNotificationSettings={
          activeModule === 'supervisor' ? () => actions.setShowNotifSettingsModal(true) : undefined
        }
        onOpenPasswordModal={() => actions.setShowPasswordModal(true)}
        onCheckForUpdates={onCheckForUpdates}
        onLogout={onLogout}
      />

      <ProfileModalsContainer
        currentEmp={currentEmp}
        setCurrentEmp={actions.setCurrentEmp}
        onUpdateEmployee={onUpdateEmployee}
        rawActiveBike={rawActiveBike}
        activeBikeNumber={activeBikeNumber}
        setVehicleRegImage={actions.setVehicleRegImage}
        showIstimaraModal={actions.showIstimaraModal}
        setShowIstimaraModal={actions.setShowIstimaraModal}
        editFieldMode={actions.editFieldMode}
        setEditFieldMode={actions.setEditFieldMode}
        showAddNameModal={actions.showAddNameModal}
        setShowAddNameModal={actions.setShowAddNameModal}
        showPasswordModal={actions.showPasswordModal}
        setShowPasswordModal={actions.setShowPasswordModal}
        showAddPhoneModal={actions.showAddPhoneModal}
        setShowAddPhoneModal={actions.setShowAddPhoneModal}
        showNotifSettingsModal={actions.showNotifSettingsModal}
        setShowNotifSettingsModal={actions.setShowNotifSettingsModal}
        showPhoneSuccessSheet={actions.showPhoneSuccessSheet}
        successSheetTranslateY={actions.successSheetTranslateY}
        triggerPhoneSavedSheet={actions.triggerPhoneSavedSheet}
        closePhoneSavedSheet={actions.closePhoneSavedSheet}
        alertConfig={actions.alertConfig}
        setAlertConfig={actions.setAlertConfig}
        lang={lang}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        t={t}
      />
    </View>
  );
});
