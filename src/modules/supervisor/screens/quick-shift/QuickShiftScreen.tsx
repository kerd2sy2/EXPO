import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { workApi } from '../../../../services/shift/work';
import { targetApi } from '../../../../services/core/targetApi';
import { IdentifierPerformance } from '../../../../types/target';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';
import { extractKeySortValue } from '../employees/Employees';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { AssignedAppsMap, DeliveryPlatformKey, NormalizedIdentifier, normalizeAndFilterIdentifiers, parseAssignedAppsMap, toBackendAppName } from '../../modals/edit-employee/helpers';
import { EmployeeIdentifierPickerOverlay } from '../../modals/edit-employee/IdentifierPickerOverlay';
import { QuickShiftEmployeeList } from './QuickShiftEmployeeList';
import { QuickShiftBikeAndAppsCard, SelectedPlatformItem } from './QuickShiftBikeAndAppsCard';
import { QuickShiftMetricsCards } from './QuickShiftMetricsCards';
import { QuickShiftSwapCard } from './QuickShiftSwapCard';
import { quickShiftStyles as s } from './quickShiftStyles';

interface QuickShiftScreenProps {
  delegates: DelegateWithStatus[];
  workingDelegates: DelegateWithStatus[];
  vehicles: VehicleItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onCompleted: () => void;
  onScroll?: (event: any) => void;
}

export const QuickShiftScreen: React.FC<QuickShiftScreenProps> = ({
  delegates,
  workingDelegates,
  vehicles,
  colors,
  isDarkMode,
  isRTL,
  onCompleted,
  onScroll,
}) => {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<DelegateWithStatus | null>(null);
  const [workingAction, setWorkingAction] = useState<'end' | 'swap'>('end');
  const [bikeNum, setBikeNum] = useState('');
  const [bikePickerOpen, setBikePickerOpen] = useState(false);
  const [bikeSearch, setBikeSearch] = useState('');
  const [kmValue, setKmValue] = useState('');
  const [lastKnownKm, setLastKnownKm] = useState<number | null>(null);
  const [loadingKm, setLoadingKm] = useState(false);
  const [selectedApps, setSelectedApps] = useState<SelectedPlatformItem[]>([]);
  const [ordersValue, setOrdersValue] = useState('');
  const [fuelValue, setFuelValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Branch identifiers for Name + Photo display & picker
  const [allIdentifiers, setAllIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [loadingIds, setLoadingIds] = useState(false);
  const [idPickerApp, setIdPickerApp] = useState<DeliveryPlatformKey | null>(null);
  const [idSearch, setIdSearch] = useState('');
  const [manualId, setManualId] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoadingIds(true);
    targetApi
      .listIdentifiers()
      .then((list) => {
        if (mounted && Array.isArray(list)) setAllIdentifiers(list);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingIds(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const allNormalizedIds = useMemo(
    () => normalizeAndFilterIdentifiers(allIdentifiers, 'ALL', '', delegates),
    [allIdentifiers, delegates]
  );

  const identifierByKey = useMemo(() => {
    const map = new Map<string, NormalizedIdentifier>();
    allNormalizedIds.forEach((item) => {
      if (item.code) {
        map.set(`${item.appKey}:${item.code}`, item);
        if (!map.has(item.code)) map.set(item.code, item);
      }
    });
    return map;
  }, [allNormalizedIds]);

  const pickerFilteredIds = useMemo(
    () =>
      idPickerApp
        ? normalizeAndFilterIdentifiers(allIdentifiers, idPickerApp, idSearch, delegates)
        : [],
    [allIdentifiers, idPickerApp, idSearch, delegates]
  );

  const workingMap = useMemo(() => {
    const m = new Map<string, DelegateWithStatus>();
    workingDelegates.forEach((w) => m.set(String(w.id), w));
    return m;
  }, [workingDelegates]);

  const loadLastKm = useCallback(async (empId: string, plate: string, fallbackKm?: number) => {
    const clean = plate.trim();
    if (!clean) {
      setLastKnownKm(null);
      return;
    }
    setLoadingKm(true);
    try {
      const res = await workApi.getLastKM(empId, clean);
      const found = res?.last_end_km || res?.last_start_km || fallbackKm || 0;
      if (found > 0) {
        setLastKnownKm(found);
        setKmValue(String(found));
      } else {
        setLastKnownKm(null);
      }
    } catch {
      if (fallbackKm && fallbackKm > 0) {
        setLastKnownKm(fallbackKm);
        setKmValue(String(fallbackKm));
      }
    } finally {
      setLoadingKm(false);
    }
  }, []);

  const handlePickDelegate = useCallback(
    (emp: DelegateWithStatus) => {
      const workingInfo = workingMap.get(String(emp.id));
      const merged: DelegateWithStatus = {
        ...emp,
        ...(workingInfo || {}),
        is_working: Boolean(
          workingInfo &&
            (workingInfo.active_session_id || workingInfo.shift_start_time || workingInfo.active_session)
        ),
      };
      setSelected(merged);
      setWorkingAction('end');
      const initialPlate = merged.active_motorcycle || merged.motorcycle_number || '';
      setBikeNum(initialPlate);
      setBikePickerOpen(false);
      setBikeSearch('');
      setOrdersValue('');
      setFuelValue('');
      setLastKnownKm(null);
      setKmValue('');

      const appsMap = parseAssignedAppsMap(
        (merged as any).assigned_apps,
        merged.application_type,
        merged.application_id
      );
      const initialApps: SelectedPlatformItem[] = (Object.entries(appsMap) as Array<[DeliveryPlatformKey, string]>)
        .filter(([, code]) => Boolean(code))
        .map(([appKey, code]) => ({ appKey, code }));
      setSelectedApps(initialApps);

      if (!merged.is_working && initialPlate) {
        const veh = vehicles.find(
          (v) => v.plate_number?.trim().toLowerCase() === initialPlate.trim().toLowerCase()
        );
        void loadLastKm(merged.id, initialPlate, veh?.current_km);
      }
    },
    [workingMap, vehicles, loadLastKm]
  );

  const filteredDelegates = useMemo(() => {
    const q = search.trim();
    const list = q
      ? delegates.filter((d) =>
          matchesArabicSearch(q, d.name, d.key_number, d.active_motorcycle || d.motorcycle_number, d.application_id)
        )
      : delegates;
    return [...list].sort((a, b) => {
      const keyA = extractKeySortValue(a.key_number);
      const keyB = extractKeySortValue(b.key_number);
      if (keyA !== keyB) return keyA - keyB;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
  }, [delegates, search]);

  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);

  useEffect(() => {
    const digits = toEnglishDigits(bikeSearch).replace(/\D/g, '');
    if (!bikePickerOpen || digits.length < 3) {
      setRemoteVehicles([]);
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      operationsApi.searchVehiclesByPlate(digits).then((list) => {
        if (active) setRemoteVehicles(list);
      });
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [bikePickerOpen, bikeSearch]);

  const filteredVehicles = useMemo(() => {
    const digits = toEnglishDigits(bikeSearch).replace(/\D/g, '');
    if (digits.length < 3) return [];
    const seen = new Set<string>();
    const merged: VehicleItem[] = [];
    for (const v of [...vehicles, ...remoteVehicles]) {
      if (!v.plate_number?.trim()) continue;
      if (!toEnglishDigits(v.plate_number).replace(/\D/g, '').includes(digits)) continue;
      const key = v.id || v.plate_number.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(v);
    }
    return merged.slice(0, 40);
  }, [vehicles, remoteVehicles, bikeSearch]);

  const handleSelectVehicle = useCallback(
    (veh: VehicleItem) => {
      const pl = veh.plate_number.trim();
      setBikeNum(pl);
      setBikePickerOpen(false);
      setBikeSearch('');
      if (selected) void loadLastKm(selected.id, pl, veh.current_km);
    },
    [selected, loadLastKm]
  );

  const toggleApp = useCallback((key: DeliveryPlatformKey) => {
    setSelectedApps((prev) => {
      if (prev.some((a) => a.appKey === key)) {
        return prev.filter((a) => a.appKey !== key);
      }
      return [...prev, { appKey: key, code: '' }];
    });
  }, []);

  const handleSelectIdentifier = useCallback(
    (item: NormalizedIdentifier) => {
      if (!idPickerApp) return;
      setSelectedApps((prev) =>
        prev.map((a) => (a.appKey === idPickerApp ? { ...a, code: item.code } : a))
      );
      setIdPickerApp(null);
      setIdSearch('');
    },
    [idPickerApp]
  );

  const handleSubmit = async () => {
    if (!selected) return;
    const isEnd = Boolean(selected.is_working);

    if (!isEnd && !bikeNum.trim()) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'يرجى اختيار الدباب أولاً.' });
      return;
    }
    if (!kmValue.trim() || isNaN(Number(toEnglishDigits(kmValue)))) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'يرجى إدخال قراءة العداد بشكل صحيح.' });
      return;
    }

    try {
      setSubmitting(true);
      const numericKm = Number(toEnglishDigits(kmValue));

      if (!isEnd) {
        const appsMap: AssignedAppsMap = {};
        selectedApps.forEach((a) => {
          if (a.code.trim()) appsMap[a.appKey] = a.code.trim();
        });
        const primary = selectedApps.find((a) => a.code.trim());
        const updatePayload: Record<string, any> = {
          motorcycle_number: bikeNum.trim(),
          assigned_apps: JSON.stringify(appsMap),
        };
        if (primary) {
          updatePayload.application_type = toBackendAppName(primary.appKey);
          updatePayload.application_id = primary.code.trim();
        }
        await supervisorApi.updateEmployee(selected.id, updatePayload).catch(() => {});

        await supervisorApi.startShiftOverride({
          employeeId: selected.id,
          motorcycleNumber: bikeNum.trim(),
          startKm: numericKm,
          overrideReason: 'بدء وردية من الإشراف',
        });
      } else {
        await supervisorApi.endShiftOverride({
          employeeId: selected.id,
          endKm: numericKm,
          ordersCount: Number(toEnglishDigits(ordersValue)) || 0,
          fuelCost: Number(toEnglishDigits(fuelValue)) || 0,
          overrideReason: 'إنهاء وردية من الإشراف',
        });
      }

      const empName = selected.name;
      setSelected(null);
      onCompleted();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: isEnd ? 'تم إنهاء الشفت' : 'تم بدء الشفت',
          message: isEnd
            ? `تم إنهاء شفت المندوب (${empName}) بنجاح.`
            : `تم بدء شفت المندوب (${empName}) على الدباب (${bikeNum.trim()}) بنجاح.`,
        });
      }, 150);
    } catch (e: any) {
      showBottomAlert({
        type: 'error',
        title: 'تعذر تنفيذ العملية',
        message: e?.message || 'حدث خطأ أثناء تنفيذ العملية.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const isEndMode = Boolean(selected?.is_working);

  return (
    <KeyboardAvoidingView
      style={[s.root, { backgroundColor: 'transparent', paddingTop: 76 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {!selected ? (
        <QuickShiftEmployeeList
          delegates={filteredDelegates}
          workingMap={workingMap}
          search={search}
          onChangeSearch={setSearch}
          onSelect={handlePickDelegate}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      ) : (
        <ScrollView
          contentContainerStyle={s.formScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          {/* Selected Delegate Summary + Switch Employee */}
          <View style={[s.empRow, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}>
            <View style={[s.empAvatar, { backgroundColor: isEndMode ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)' }]}>
              <Ionicons name="person" size={20} color={isEndMode ? '#ef4444' : '#10b981'} />
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[s.empName, { color: colors.textPrimary }]} numberOfLines={1}>
                {selected.name}
              </Text>
              <Text style={[s.empMeta, { color: colors.textSecondary }]}>
                {isEndMode ? 'يعمل الآن — إنهاء الشفت' : 'متاح — بدء شفت جديد'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setSelected(null)} style={s.actionChip} activeOpacity={0.78}>
              <Ionicons name="people-outline" size={14} color={colors.primary} />
              <Text style={[s.actionChipText, { color: colors.primary }]}>تغيير المندوب</Text>
            </TouchableOpacity>
          </View>

          {!isEndMode && (
            <QuickShiftBikeAndAppsCard
              bikeNum={bikeNum}
              bikePickerOpen={bikePickerOpen}
              onToggleBikePicker={() => setBikePickerOpen((p) => !p)}
              bikeSearch={bikeSearch}
              onChangeBikeSearch={setBikeSearch}
              filteredVehicles={filteredVehicles}
              onSelectVehicle={handleSelectVehicle}
              selectedApps={selectedApps}
              identifierByKey={identifierByKey}
              onToggleApp={toggleApp}
              onOpenIdentifierPicker={(key) => {
                setIdSearch('');
                setManualId('');
                setIdPickerApp(key);
              }}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
            />
          )}

          {isEndMode && (
            <View style={{ flexDirection: rowDir, gap: 8 }}>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => setWorkingAction('end')}
                style={[s.actionChip, { flex: 1, justifyContent: 'center', paddingVertical: 10, borderWidth: 1, borderColor: workingAction === 'end' ? '#ef4444' : colors.border, backgroundColor: workingAction === 'end' ? 'rgba(239,68,68,0.12)' : colors.card }]}
              >
                <Text style={[s.actionChipText, { color: workingAction === 'end' ? '#ef4444' : colors.textSecondary }]}>إنهاء الشفت</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => setWorkingAction('swap')}
                style={[s.actionChip, { flex: 1, justifyContent: 'center', paddingVertical: 10, borderWidth: 1, borderColor: workingAction === 'swap' ? colors.primary : colors.border, backgroundColor: workingAction === 'swap' ? colors.primary + '16' : colors.card }]}
              >
                <Text style={[s.actionChipText, { color: workingAction === 'swap' ? colors.primary : colors.textSecondary }]}>تغيير الدباب</Text>
              </TouchableOpacity>
            </View>
          )}

          {isEndMode && workingAction === 'swap' ? (
            <QuickShiftSwapCard
              delegate={selected}
              vehicles={vehicles}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              onSwapped={() => {
                setSelected(null);
                onCompleted();
              }}
            />
          ) : (
            <>
              <QuickShiftMetricsCards
                isEndMode={isEndMode}
                kmValue={kmValue}
                onChangeKm={setKmValue}
                loadingKm={loadingKm}
                lastKnownKm={lastKnownKm}
                startKm={selected.start_km}
                ordersValue={ordersValue}
                onChangeOrders={setOrdersValue}
                fuelValue={fuelValue}
                onChangeFuel={setFuelValue}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
              />

              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: isEndMode ? '#ef4444' : '#10b981' }]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={s.submitText}>{isEndMode ? 'تأكيد إنهاء الشفت' : 'تأكيد بدء الشفت'}</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}

      <EmployeeIdentifierPickerOverlay
        visible={Boolean(idPickerApp)}
        loadingIdentifiers={loadingIds}
        filteredIdentifiers={pickerFilteredIds}
        applicationId={selectedApps.find((a) => a.appKey === idPickerApp)?.code || ''}
        modalAppFilter={idPickerApp || 'keeta'}
        identifierSearchText={idSearch}
        manualIdInput={manualId}
        onChangeAppFilter={() => {}}
        onChangeSearch={setIdSearch}
        onChangeManual={setManualId}
        onSelectIdentifier={handleSelectIdentifier}
        onApplyManual={(code) => {
          if (idPickerApp && code.trim()) {
            setSelectedApps((prev) =>
              prev.map((a) => (a.appKey === idPickerApp ? { ...a, code: code.trim() } : a))
            );
          }
          setIdPickerApp(null);
        }}
        onClose={() => setIdPickerApp(null)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />
    </KeyboardAvoidingView>
  );
};
