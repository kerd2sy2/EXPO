import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { DeliveryPlatformKey } from './helpers';
import { editEmployeeStyles as styles } from './styles';
import { EmployeeEditFormBody } from './FormBody';
import { EmployeePlatePickerOverlay } from './PlatePickerOverlay';
import { EmployeeIdentifierPickerOverlay } from './IdentifierPickerOverlay';
import { EmployeePasswordModal } from './PasswordModal';
import { useEditEmployeeForm } from './useEditEmployeeForm';
import { useEditEmployeeSubmit } from './useEditEmployeeSubmit';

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
  const form = useEditEmployeeForm({ visible, employee, vehicles, allDelegates, onClose });
  const { scanningDoc, saving, errorMsg, handlePickContactPhone, handlePickDocumentImage, handleSave } =
    useEditEmployeeSubmit({ employee, onClose, onSuccess, form });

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
              name={form.name}
              setName={form.setName}
              personalImage={form.personalImage}
              onPickPersonalImage={() => handlePickDocumentImage('personal', false)}
              phone={form.phone}
              setPhone={form.setPhone}
              onPickContactPhone={handlePickContactPhone}
              nationalId={form.nationalId}
              setNationalId={form.setNationalId}
              employeeNumber={form.employeeNumber}
              setEmployeeNumber={form.setEmployeeNumber}
              iqamaExpirationDate={form.iqamaExpirationDate}
              setIqamaExpirationDate={form.setIqamaExpirationDate}
              licenseExpirationDate={form.licenseExpirationDate}
              setLicenseExpirationDate={form.setLicenseExpirationDate}
              nationalIdImage={form.nationalIdImage}
              drivingLicenseImage={form.drivingLicenseImage}
              scanningDoc={scanningDoc}
              onPickDoc={(kind, fromCamera) => handlePickDocumentImage(kind, fromCamera)}
              workStatus={form.workStatus}
              setWorkStatus={form.setWorkStatus}
              jobRole={form.jobRole}
              setJobRole={form.setJobRole}
              shift={form.shift}
              setShift={form.setShift}
              vehicleType={form.vehicleType}
              setVehicleType={form.setVehicleType}
              motorcycleNumber={form.motorcycleNumber}
              setMotorcycleNumber={form.setMotorcycleNumber}
              keyNumber={form.keyNumber}
              setKeyNumber={form.setKeyNumber}
              plateComponents={form.plateComponents}
              onOpenPlatePicker={() => {
                form.setPlateSearchText('');
                form.setManualPlateInput(form.motorcycleNumber || '');
                form.setIsPlateModalOpen(true);
              }}
              applicationType={form.applicationType}
              assignedAppsMap={form.assignedAppsMap}
              onSelectDeliveryApp={(key) => {
                const pk = key as DeliveryPlatformKey;
                form.setApplicationType(pk);
                form.setModalAppFilter(pk);
              }}
              applicationId={form.applicationId}
              setApplicationId={(v) => {
                form.setPlatformIdentifierId(form.applicationType, v);
                if (!v) form.setSelectedIdentOverride(null);
              }}
              selectedIdentifierInfo={form.selectedIdentifierInfo}
              onOpenIdentifierPicker={() => {
                form.setIdentifierSearchText('');
                form.setManualIdInput(form.applicationId || '');
                form.setModalAppFilter(form.applicationType);
                form.setIsIdentifierModalOpen(true);
              }}
              showPasswordSection={form.showPasswordSection}
              setShowPasswordSection={form.setShowPasswordSection}
              newPassword={form.newPassword}
              setNewPassword={form.setNewPassword}
              lastSetPassword={form.lastSetPassword}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
            />
          </ModuleErrorBoundary>

          <View
            style={[
              styles.pageFooter,
              {
                backgroundColor: colors.card,
                borderTopColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderColor: colors.border },
              ]}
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
          visible={form.showPasswordSection}
          employeeId={employee.id}
          employeeName={form.name || employee.name || ''}
          onClose={() => form.setShowPasswordSection(false)}
          onPasswordSaved={(savedPass) => form.setLastSetPassword(savedPass)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />

        <EmployeePlatePickerOverlay
          visible={form.isPlateModalOpen}
          vehicles={form.filteredVehicles}
          motorcycleNumber={form.motorcycleNumber}
          plateSearchText={form.plateSearchText}
          manualPlateInput={form.manualPlateInput}
          onChangeSearch={form.setPlateSearchText}
          onChangeManual={form.setManualPlateInput}
          onSelectVehicle={(v) => {
            form.setMotorcycleNumber(v.plate_number);
            form.setIsPlateModalOpen(false);
          }}
          onApplyManual={(plate) => {
            form.setMotorcycleNumber(plate);
            form.setIsPlateModalOpen(false);
          }}
          onClose={() => form.setIsPlateModalOpen(false)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />

        <EmployeeIdentifierPickerOverlay
          visible={form.isIdentifierModalOpen}
          loadingIdentifiers={form.loadingIdentifiers}
          filteredIdentifiers={form.filteredIdentifiers}
          applicationId={form.applicationId}
          modalAppFilter={form.modalAppFilter}
          identifierSearchText={form.identifierSearchText}
          manualIdInput={form.manualIdInput}
          onChangeAppFilter={form.setModalAppFilter}
          onChangeSearch={form.setIdentifierSearchText}
          onChangeManual={form.setManualIdInput}
          onSelectIdentifier={(item) => {
            const val = item.code || item.driverName;
            form.setPlatformIdentifierId(item.appKey, val);
            form.setApplicationType(item.appKey);
            form.setSelectedIdentOverride({
              name: item.driverName || item.code,
              code: item.code || val,
              imageUrl: item.imageUrl,
            });
            form.setIsIdentifierModalOpen(false);
          }}
          onApplyManual={() => form.setIsIdentifierModalOpen(false)}
          onClose={() => form.setIsIdentifierModalOpen(false)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      </SafeAreaView>
    </View>
  );
};
