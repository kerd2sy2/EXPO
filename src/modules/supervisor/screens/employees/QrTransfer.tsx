import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { operationsApi, VehicleItem } from '../../../../services/shift/operations';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { targetApi } from '../../../../services/core/targetApi';
import { IdentifierPerformance } from '../../../../types/target';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import {
  DeliveryPlatformKey,
  normalizeAndFilterIdentifiers,
  toBackendAppName,
} from '../../modals/edit-employee/helpers';
import {
  AssignedAppEntry,
  MultiAppKey,
  serializeAssignedApps,
} from '../../../../utils/assignedAppsHelper';
import { resolveScannedDelegate } from '../../../../components/modals/common/qr-scanner/helpers';
import { qrScannerStyles as styles } from '../../../../components/modals/common/qr-scanner/styles';
import { DelegateQrCameraStep } from '../../../../components/modals/common/qr-scanner/CameraStep';
import { DelegateQrLinkFormStep } from '../../../../components/modals/common/qr-scanner/LinkFormStep';

interface DelegateQrTransferScreenProps {
  branchDelegates: DelegateWithStatus[];
  branchId?: string;
  onEmployeeUpdated: () => void;
  onDone: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const DelegateQrTransferScreen: React.FC<DelegateQrTransferScreenProps> = ({
  branchDelegates,
  branchId,
  onEmployeeUpdated,
  onDone,
  colors,
  isDarkMode,
  isRTL,
}) => {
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
  const [isPermanent, setIsPermanent] = useState(false);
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
    loadReferenceData();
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
      const prevBike = (delegate.motorcycle_number || '').trim();
      const payload: Record<string, any> = isPermanent
        ? {
            application_type: primary.app_type,
            assigned_apps: serializeAssignedApps(cleanApps),
          }
        : {
            assigned_apps: serializeAssignedApps(cleanApps, {
              temporary: true,
              prevMotorcycle: cleanPlate && prevBike && cleanPlate !== prevBike ? prevBike : undefined,
            }),
          };
      if (cleanPlate) payload.motorcycle_number = cleanPlate;
      if (isPermanent && primary.app_id) payload.application_id = primary.app_id;

      await supervisorApi.updateEmployee(delegate.id, payload);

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
      onDone();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: 'تم نقل البيانات بنجاح',
          message: `تم نقل البيانات إلى (${delegate.name}) — ${isPermanent ? 'تثبيت دائم' : 'مؤقت للشفت الحالي فقط'} (${cleanApps.length} ${cleanApps.length > 1 ? 'تطبيقات' : 'تطبيق'}${cleanPlate ? ` • دباب ${cleanPlate}` : ''}).`,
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

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      {step === 'scan' ? (
        <>
          <DelegateQrCameraStep
            visible={step === 'scan'}
            branchDelegates={branchDelegates}
            resolving={resolving || saving}
            scanError={scanError}
            onBarcodeScanned={handleBarcodeScanned}
            onSelectManualDelegate={transferDataToDelegate}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />
          <View
            style={[
              styles.footer,
              { backgroundColor: colors.card, borderTopColor: colors.border, flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <TouchableOpacity
              onPress={() => setStep('form')}
              disabled={saving}
              style={[styles.saveBtn, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={18} color={colors.textPrimary} />
                <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14 }}>
                  رجوع لتعديل البيانات
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </>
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
          <View
            style={{
              backgroundColor: colors.card,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              paddingHorizontal: 14,
              paddingTop: 10,
              paddingBottom: 14,
              gap: 10,
            }}
          >
            {/* Temporary vs Permanent Mode Toggle */}
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => setIsPermanent(false)}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 8,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: !isPermanent ? colors.primary : colors.border,
                  backgroundColor: !isPermanent ? colors.primary + '18' : isDarkMode ? '#0f172a' : '#f8fafc',
                }}
              >
                <Ionicons name="time-outline" size={16} color={!isPermanent ? colors.primary : colors.textSecondary} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: !isPermanent ? colors.primary : colors.textSecondary }}>
                  مؤقت (للشفت فقط)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setIsPermanent(true)}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 8,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: isPermanent ? '#16a34a' : colors.border,
                  backgroundColor: isPermanent ? '#16a34a1a' : isDarkMode ? '#0f172a' : '#f8fafc',
                }}
              >
                <Ionicons name="lock-closed-outline" size={15} color={isPermanent ? '#16a34a' : colors.textSecondary} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: isPermanent ? '#16a34a' : colors.textSecondary }}>
                  دائم (تثبيت)
                </Text>
              </TouchableOpacity>
            </View>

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
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="scan-outline" size={20} color="#ffffff" />
                  <Text style={styles.saveBtnText}>مسح باركود المندوب للنقل</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
};
