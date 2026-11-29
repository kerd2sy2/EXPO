import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { operationsApi, VehicleItem } from '../../../../services/shift/operations';
import { DelegateWithStatus, supervisorApi } from '../../../../modules/supervisor/services/supervisorApi';
import { targetApi } from '../../../../services/core/targetApi';
import { IdentifierPerformance } from '../../../../types/target';
import { showBottomAlert } from '../ActionAlert';
import {
  DeliveryPlatformKey,
  normalizeAndFilterIdentifiers,
  toBackendAppName,
} from '../../../../modules/supervisor/modals/edit-employee/helpers';
import {
  AssignedAppEntry,
  MultiAppKey,
  serializeAssignedApps,
} from '../../../../utils/assignedAppsHelper';
import { resolveScannedDelegate, subscribeDelegateQrScanner } from './helpers';
import { qrScannerStyles as styles } from './styles';
import { DelegateQrCameraStep } from './CameraStep';
import { DelegateQrLinkFormStep } from './LinkFormStep';

interface DelegateQrScannerModalProps {
  branchDelegates: DelegateWithStatus[];
  branchId?: string;
  onEmployeeUpdated: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const DelegateQrScannerModal: React.FC<DelegateQrScannerModalProps> = ({
  branchDelegates,
  branchId,
  onEmployeeUpdated,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<'form' | 'scan'>('form');
  const [resolving, setResolving] = useState(false);
  const [scanError, setScanError] = useState('');

  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [allIdentifiers, setAllIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [loadingRefs, setLoadingRefs] = useState(false);

  const [selectedPlate, setSelectedPlate] = useState('');
  const [assignedApps, setAssignedApps] = useState<AssignedAppEntry[]>([
    { app_type: 'keeta', app_id: '' },
  ]);
  const [activePlatform, setActivePlatform] = useState<DeliveryPlatformKey>('keeta');
  const [saving, setSaving] = useState(false);

  const activeIdentifier =
    assignedApps.find((a) => a.app_type === activePlatform)?.app_id || '';

  const loadReferenceData = useCallback(async () => {
    try {
      setLoadingRefs(true);
      const [vehiclesList, idsList] = await Promise.all([
        operationsApi.getVehicles(branchId).catch(() => []),
        targetApi.listIdentifiers().catch(() => []),
      ]);
      if (Array.isArray(vehiclesList)) setVehicles(vehiclesList);
      if (Array.isArray(idsList)) setAllIdentifiers(idsList);
    } finally {
      setLoadingRefs(false);
    }
  }, [branchId]);

  useEffect(() => {
    return subscribeDelegateQrScanner(() => {
      setStep('form');
      setScanError('');
      setSelectedPlate('');
      setAssignedApps([{ app_type: 'keeta', app_id: '' }]);
      setActivePlatform('keeta');
      setVisible(true);
      loadReferenceData();
    });
  }, [loadReferenceData]);

  const transferDataToDelegate = async (delegate: DelegateWithStatus) => {
    if (!delegate?.id || saving) return;
    const cleanPlate = toEnglishDigits(selectedPlate.trim());
    const cleanApps: AssignedAppEntry[] = assignedApps.map((a) => ({
      app_type: a.app_type,
      app_id: toEnglishDigits((a.app_id || '').trim()),
    }));
    const primary = cleanApps[0] || { app_type: 'keeta' as MultiAppKey, app_id: '' };

    try {
      setSaving(true);
      const payload: Record<string, any> = {
        application_type: primary.app_type,
        assigned_apps: serializeAssignedApps(cleanApps),
      };
      if (cleanPlate) payload.motorcycle_number = cleanPlate;
      if (primary.app_id) payload.application_id = primary.app_id;

      await supervisorApi.updateEmployee(delegate.id, payload);

      // Register any new identifiers across all selected apps
      for (const entry of cleanApps) {
        if (!entry.app_id) continue;
        const platKey = entry.app_type as DeliveryPlatformKey;
        const existingForPlat = normalizeAndFilterIdentifiers(
          allIdentifiers,
          platKey,
          '',
          branchDelegates
        );
        const alreadyExists = existingForPlat.some(
          (it) => toEnglishDigits(it.code).toLowerCase() === entry.app_id.toLowerCase()
        );
        if (!alreadyExists) {
          await targetApi
            .createIdentifier({
              name: entry.app_id,
              code: entry.app_id,
              app_name: toBackendAppName(platKey),
            })
            .catch(() => {});
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onEmployeeUpdated();
      setVisible(false);
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: 'تم نقل البيانات بنجاح',
          message: `تم نقل البيانات إلى (${delegate.name}) بنجاح (${cleanApps.length} ${cleanApps.length > 1 ? 'تطبيقات' : 'تطبيق'}${cleanPlate ? ` • دباب ${cleanPlate}` : ''}).`,
        });
      }, 150);
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setScanError(err?.message || 'حدث خطأ أثناء نقل البيانات للمندوب.');
    } finally {
      setSaving(false);
    }
  };

  const handleBarcodeScanned = async (rawData: string) => {
    if (resolving || saving) return;
    try {
      setResolving(true);
      setScanError('');
      const matched = await resolveScannedDelegate(rawData, branchDelegates);
      if (!matched) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setScanError('لم يتم العثور على مندوب مطابق لهذا الرمز.');
        return;
      }
      await transferDataToDelegate(matched);
    } finally {
      setResolving(false);
    }
  };

  const handleToggleOrFocusPlatform = (platform: DeliveryPlatformKey) => {
    const key = platform as MultiAppKey;
    const exists = assignedApps.some((a) => a.app_type === key);
    if (!exists) {
      setAssignedApps((prev) => [...prev, { app_type: key, app_id: '' }]);
      setActivePlatform(platform);
      return;
    }
    if (activePlatform !== platform) {
      setActivePlatform(platform);
      return;
    }
    if (assignedApps.length > 1) {
      const next = assignedApps.filter((a) => a.app_type !== key);
      setAssignedApps(next);
      setActivePlatform((next[0]?.app_type as DeliveryPlatformKey) || 'keeta');
    }
  };

  const handleRemovePlatform = (platform: DeliveryPlatformKey) => {
    if (assignedApps.length <= 1) return;
    const next = assignedApps.filter((a) => a.app_type !== platform);
    setAssignedApps(next);
    if (activePlatform === platform) {
      setActivePlatform((next[0]?.app_type as DeliveryPlatformKey) || 'keeta');
    }
  };

  const handleIdentifierChange = (idCode: string) => {
    const clean = toEnglishDigits(idCode);
    setAssignedApps((prev) => {
      const exists = prev.some((a) => a.app_type === activePlatform);
      if (!exists) {
        return [...prev, { app_type: activePlatform as MultiAppKey, app_id: clean }];
      }
      return prev.map((a) => (a.app_type === activePlatform ? { ...a, app_id: clean } : a));
    });
  };

  const handleClose = () => {
    if (saving) return;
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={handleClose}>
      <SafeAreaView style={[styles.pageContainer, { backgroundColor: colors.bg }]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.card,
              borderBottomColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => (step === 'scan' ? setStep('form') : handleClose())}
            disabled={saving}
            style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}
            activeOpacity={0.75}
          >
            <Ionicons
              name={step === 'scan' ? (isRTL ? 'arrow-forward' : 'arrow-back') : 'close'}
              size={22}
              color={colors.textPrimary}
            />
          </TouchableOpacity>

          <View style={[styles.headerTitleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {step === 'form' ? 'تجهيز بيانات المندوب' : 'مسح باركود المندوب'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              {step === 'form'
                ? 'اختر الدباب والتطبيقات والمعرفات ثم امسح باركود المندوب'
                : 'وجّه الكاميرا لباركود المندوب لنقل البيانات فوراً'}
            </Text>
          </View>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {step === 'scan' ? (
            <DelegateQrCameraStep
              visible={visible && step === 'scan'}
              branchDelegates={branchDelegates}
              resolving={resolving || saving}
              scanError={scanError}
              onBarcodeScanned={handleBarcodeScanned}
              onSelectManualDelegate={transferDataToDelegate}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
            />
          ) : (
            <>
              <DelegateQrLinkFormStep
                delegate={null}
                vehicles={vehicles}
                allIdentifiers={allIdentifiers}
                branchDelegates={branchDelegates}
                loadingRefs={loadingRefs}
                selectedPlate={selectedPlate}
                onSelectPlate={setSelectedPlate}
                assignedApps={assignedApps}
                activePlatform={activePlatform}
                onToggleOrFocusPlatform={handleToggleOrFocusPlatform}
                onRemovePlatform={handleRemovePlatform}
                selectedIdentifier={activeIdentifier}
                onSelectIdentifier={handleIdentifierChange}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
              />

              {/* Footer */}
              <View
                style={[
                  styles.footer,
                  {
                    backgroundColor: colors.card,
                    borderTopColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={handleClose}
                  disabled={saving}
                  style={[
                    styles.cancelBtn,
                    { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderColor: colors.border },
                  ]}
                  activeOpacity={0.78}
                >
                  <Text style={{ color: colors.textSecondary, fontWeight: '800', fontSize: 14 }}>إغلاق</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setScanError('');
                    setStep('scan');
                  }}
                  disabled={saving}
                  style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]}
                  activeOpacity={0.85}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="scan-outline" size={20} color="#ffffff" />
                      <Text style={styles.saveBtnText}>مسح باركود المندوب للنقل</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};
