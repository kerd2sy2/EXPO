import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { workApi } from '../../../../services/shift/work';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { SaudiMotorcyclePlate } from '../../../../components/ui/SaudiMotorcyclePlate';
import { fieldStyles as styles } from './fieldStyles';
import { fieldOverrideStyles as local } from './fieldOverrideStyles';

interface FieldOverrideModalProps {
  delegate: DelegateWithStatus | null;
  mode: 'start' | 'end' | null;
  vehicles?: VehicleItem[];
  colors: ThemeColors;
  isDarkMode?: boolean;
  isRTL: boolean;
  onClose: () => void;
  onSuccess: (employeeId: string, dName: string, wasStart: boolean) => void;
}

const splitPlateParts = (raw?: string) => {
  const s = toEnglishDigits(raw || '');
  const digits = (s.match(/\d+/g) || []).join('').slice(0, 4);
  const letters = s.replace(/[\d\s\-_/]+/g, '').trim();
  return { digits, letters };
};

export const FieldOverrideModal: React.FC<FieldOverrideModalProps> = ({
  delegate,
  mode,
  vehicles = [],
  colors,
  isDarkMode = false,
  isRTL,
  onClose,
  onSuccess,
}) => {
  const [bikeNum, setBikeNum] = useState('');
  const [kmValue, setKmValue] = useState('');
  const [lastKnownKm, setLastKnownKm] = useState<number | null>(null);
  const [loadingLastKm, setLoadingLastKm] = useState(false);
  const [bikePickerOpen, setBikePickerOpen] = useState(false);
  const [bikeSearch, setBikeSearch] = useState('');
  const [ordersValue, setOrdersValue] = useState('');
  const [fuelValue, setFuelValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadLastKmForBike = useCallback(
    async (empId: string, plate: string, fallbackKm?: number) => {
      const cleanPlate = plate.trim();
      if (!cleanPlate) {
        setLastKnownKm(null);
        return;
      }
      setLoadingLastKm(true);
      try {
        const res = await workApi.getLastKM(empId, cleanPlate);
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
        setLoadingLastKm(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!delegate || !mode) return;
    const initialPlate = delegate.active_motorcycle || delegate.motorcycle_number || '';
    setBikeNum(initialPlate);
    setKmValue(mode === 'start' && delegate.start_km ? String(delegate.start_km) : '');
    setLastKnownKm(null);
    setBikePickerOpen(false);
    setBikeSearch('');
    setOrdersValue('');
    setFuelValue('');

    if (mode === 'start' && initialPlate) {
      const matchedVeh = vehicles.find(
        (v) => v.plate_number?.trim().toLowerCase() === initialPlate.trim().toLowerCase()
      );
      void loadLastKmForBike(delegate.id, initialPlate, matchedVeh?.current_km);
    }
  }, [delegate, mode, vehicles, loadLastKmForBike]);

  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);
  useEffect(() => {
    const digits = toEnglishDigits(bikeSearch).replace(/\D/g, '');
    if (!bikePickerOpen || digits.length < 3) { setRemoteVehicles([]); return; }
    let active = true;
    const t = setTimeout(() => { operationsApi.searchVehiclesByPlate(digits).then((l) => { if (active) setRemoteVehicles(l); }); }, 200);
    return () => { active = false; clearTimeout(t); };
  }, [bikePickerOpen, bikeSearch]);

  const filteredVehicles = useMemo(() => {
    const digits = toEnglishDigits(bikeSearch).replace(/\D/g, '');
    if (digits.length < 3) return [];
    const seen = new Set<string>();
    return [...vehicles, ...remoteVehicles].filter((v) => {
      if (!v.plate_number?.trim() || !toEnglishDigits(v.plate_number).replace(/\D/g, '').includes(digits)) return false;
      const k = v.id || v.plate_number.trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 40);
  }, [vehicles, remoteVehicles, bikeSearch]);

  const handleSelectVehicle = useCallback(
    (veh: VehicleItem) => {
      const plate = veh.plate_number.trim();
      setBikeNum(plate);
      setBikePickerOpen(false);
      setBikeSearch('');
      if (delegate) {
        void loadLastKmForBike(delegate.id, plate, veh.current_km);
      }
    },
    [delegate, loadLastKmForBike]
  );

  const handleSubmitOverride = async () => {
    if (!delegate || !mode) return;

    if (mode === 'start' && !bikeNum.trim()) {
      showBottomAlert({
        type: 'warning',
        title: 'بيانات مطلوبة',
        message: 'يرجى اختيار الدباب لبدء الوردية.',
      });
      return;
    }
    if (!kmValue.trim() || isNaN(Number(toEnglishDigits(kmValue)))) {
      showBottomAlert({
        type: 'warning',
        title: 'بيانات مطلوبة',
        message: 'يرجى إدخال قراءة العداد (الكيلومتر) بشكل صحيح.',
      });
      return;
    }

    try {
      setSubmitting(true);
      const numericKm = Number(toEnglishDigits(kmValue));

      if (mode === 'start') {
        await supervisorApi.startShiftOverride({
          employeeId: delegate.id,
          motorcycleNumber: bikeNum.trim(),
          startKm: numericKm,
          overrideReason: 'بدء وردية بواسطة المشرف',
        });
      } else {
        await supervisorApi.endShiftOverride({
          employeeId: delegate.id,
          endKm: numericKm,
          ordersCount: Number(toEnglishDigits(ordersValue)) || 0,
          fuelCost: Number(toEnglishDigits(fuelValue)) || 0,
          overrideReason: 'إنهاء وردية بواسطة المشرف',
        });
      }

      const targetEmpId = String(delegate.id);
      const dName = delegate.name;
      const wasStart = mode === 'start';

      onSuccess(targetEmpId, dName, wasStart);

      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: wasStart ? 'تم بدء الوردية' : 'تم إنهاء الوردية',
          message: wasStart
            ? `تم فتح وردية عمل للمندوب (${dName}) على الدباب (${bikeNum.trim()}) بنجاح.`
            : `تم إنهاء وردية المندوب (${dName}) بنجاح.`,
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
  const activePlate = splitPlateParts(bikeNum);
  const accentBg = isDarkMode ? 'rgba(255,255,255,0.05)' : '#f8fafc';

  return (
    <Modal visible={Boolean(delegate && mode)} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
          <View style={local.sheetHandle} />

          <View style={[local.headerRow, { flexDirection: rowDir }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[local.modalTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                {delegate?.name}
              </Text>
              <Text style={[local.modalSubtitle, { color: colors.textSecondary }]}>
                {mode === 'start' ? 'بدء وردية عمل من الإشراف' : 'إنهاء وردية عمل من الإشراف'}
              </Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {mode === 'start' && (
              <View style={[local.sectionCard, { backgroundColor: accentBg, borderColor: colors.border }]}>
                <View style={[local.sectionTopRow, { flexDirection: rowDir }]}>
                  <Text style={[local.sectionLabel, { color: colors.textSecondary }]}>لوحة الدباب</Text>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => setBikePickerOpen((prev) => !prev)}
                    style={[local.switchBikeBtn, { backgroundColor: 'rgba(234, 88, 12, 0.12)' }]}
                  >
                    <Ionicons
                      name={bikePickerOpen ? 'chevron-up' : 'swap-horizontal-outline'}
                      size={15}
                      color={colors.primary}
                    />
                    <Text style={[local.switchBikeText, { color: colors.primary }]}>
                      {bikePickerOpen ? 'إخفاء القائمة' : 'تغيير الدباب'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={local.platePreviewWrap}>
                  {activePlate.digits || activePlate.letters ? (
                    <SaudiMotorcyclePlate
                      digits={activePlate.digits}
                      letters={activePlate.letters}
                      editable={false}
                      isDarkMode={isDarkMode}
                      scale={0.82}
                    />
                  ) : (
                    <TouchableOpacity
                      onPress={() => setBikePickerOpen(true)}
                      style={[local.emptyPlateBtn, { borderColor: colors.border }]}
                    >
                      <Ionicons name="bicycle-outline" size={22} color={colors.primary} />
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary }}>
                        اضغط لاختيار دباب من الفرع
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {bikePickerOpen && (
                  <View style={[local.pickerBox, { borderColor: colors.border, backgroundColor: colors.card }]}>
                    <View style={[local.searchBar, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: rowDir }]}>
                      <Ionicons name="search-outline" size={17} color={colors.textSecondary} />
                      <TextInput
                        style={[local.searchInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                        placeholder="اكتب 3 أرقام من لوحة الدباب..."
                        placeholderTextColor={colors.textSecondary}
                        keyboardType="number-pad"
                        value={bikeSearch}
                        onChangeText={setBikeSearch}
                      />
                    </View>
                    <ScrollView style={{ maxHeight: 190 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                      {toEnglishDigits(bikeSearch).replace(/\D/g, '').length < 3 ? (
                        <Text style={[local.emptySearch, { color: colors.textSecondary }]}>
                          اكتب 3 أرقام من رقم اللوحة لإظهار الدبابات المشابهة
                        </Text>
                      ) : filteredVehicles.length === 0 ? (
                        <Text style={[local.emptySearch, { color: colors.textSecondary }]}>
                          لا توجد دبابات مطابقة للبحث
                        </Text>
                      ) : (
                        filteredVehicles.map((veh) => {
                          const selected = veh.plate_number?.trim() === bikeNum.trim();
                          const parts = splitPlateParts(veh.plate_number);
                          return (
                            <TouchableOpacity
                              key={veh.id}
                              activeOpacity={0.78}
                              onPress={() => handleSelectVehicle(veh)}
                              style={[
                                local.vehicleRow,
                                {
                                  flexDirection: rowDir,
                                  backgroundColor: selected ? 'rgba(234, 88, 12, 0.1)' : accentBg,
                                  borderColor: selected ? colors.primary : colors.border,
                                },
                              ]}
                            >
                              <View style={local.miniPlateWrap}>
                                <SaudiMotorcyclePlate
                                  digits={parts.digits}
                                  letters={parts.letters}
                                  editable={false}
                                  isDarkMode={isDarkMode}
                                  scale={0.44}
                                />
                              </View>
                              <View style={{ flex: 1, alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
                                {veh.current_km ? (
                                  <Text style={[local.vehKmText, { color: colors.textPrimary }]}>
                                    {veh.current_km.toLocaleString()} كم
                                  </Text>
                                ) : null}
                                {veh.key_number ? (
                                  <Text style={[local.vehSubText, { color: colors.textSecondary }]}>
                                    مفتاح #{veh.key_number}
                                  </Text>
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </ScrollView>
                  </View>
                )}
              </View>
            )}

            {/* Modern Digital Odometer Card */}
            <View style={[local.odometerCard, { backgroundColor: accentBg, borderColor: colors.border }]}>
              <View style={[local.sectionTopRow, { flexDirection: rowDir }]}>
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                  <View style={[local.iconBox, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#fff7ed' }]}>
                    <Ionicons name="speedometer-outline" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                  </View>
                  <Text style={[local.sectionLabel, { color: colors.textPrimary }]}>
                    {mode === 'start' ? 'عداد البداية' : 'عداد النهاية'}
                  </Text>
                </View>

                {mode === 'start' ? (
                  loadingLastKm ? (
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 5 }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>جاري الجلب...</Text>
                    </View>
                  ) : lastKnownKm ? (
                    <View style={local.lastKmPill}>
                      <Text style={local.lastKmText}>آخر عداد: {lastKnownKm.toLocaleString()}</Text>
                    </View>
                  ) : null
                ) : delegate?.start_km ? (
                  <View style={local.lastKmPill}>
                    <Text style={local.lastKmText}>البداية: {Number(delegate.start_km).toLocaleString()}</Text>
                  </View>
                ) : null}
              </View>

              <View
                style={[
                  local.odometerInputWrap,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    flexDirection: rowDir,
                  },
                ]}
              >
                <TextInput
                  style={[local.odometerInput, { color: colors.textPrimary }]}
                  placeholder="00000"
                  placeholderTextColor={isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}
                  keyboardType="numeric"
                  value={kmValue}
                  onChangeText={(v) => setKmValue(toEnglishDigits(v))}
                />
                <View style={[local.kmUnitPill, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}>
                  <Text style={[local.kmUnitText, { color: colors.textSecondary }]}>كم</Text>
                </View>
              </View>
            </View>

            {mode === 'end' && (
              <>
                <View style={[local.odometerCard, { backgroundColor: accentBg, borderColor: colors.border }]}>
                  <View style={[local.sectionTopRow, { flexDirection: rowDir }]}>
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                      <View style={[local.iconBox, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#ecfdf5' }]}>
                        <Ionicons name="cube-outline" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                      </View>
                      <Text style={[local.sectionLabel, { color: colors.textPrimary }]}>عدد الطلبات</Text>
                    </View>
                  </View>
                  <View style={[local.odometerInputWrap, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}>
                    <TextInput
                      style={[local.odometerInput, { color: colors.textPrimary }]}
                      placeholder="0"
                      placeholderTextColor={isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}
                      keyboardType="numeric"
                      value={ordersValue}
                      onChangeText={(v) => setOrdersValue(toEnglishDigits(v))}
                    />
                    <View style={[local.kmUnitPill, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}>
                      <Text style={[local.kmUnitText, { color: colors.textSecondary }]}>طلب</Text>
                    </View>
                  </View>
                </View>

                <View style={[local.odometerCard, { backgroundColor: accentBg, borderColor: colors.border }]}>
                  <View style={[local.sectionTopRow, { flexDirection: rowDir }]}>
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                      <View style={[local.iconBox, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#fef3c7' }]}>
                        <Ionicons name="flame-outline" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                      </View>
                      <Text style={[local.sectionLabel, { color: colors.textPrimary }]}>البنزين</Text>
                    </View>
                  </View>
                  <View style={[local.odometerInputWrap, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}>
                    <TextInput
                      style={[local.odometerInput, { color: colors.textPrimary }]}
                      placeholder="0"
                      placeholderTextColor={isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}
                      keyboardType="decimal-pad"
                      value={fuelValue}
                      onChangeText={(v) => setFuelValue(toEnglishDigits(v))}
                    />
                    <View style={[local.kmUnitPill, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}>
                      <Text style={[local.kmUnitText, { color: colors.textSecondary }]}>ريال</Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            <TouchableOpacity
              style={[
                styles.submitOverrideBtn,
                { backgroundColor: mode === 'start' ? '#10b981' : '#ef4444', marginTop: 6 },
              ]}
              onPress={handleSubmitOverride}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitOverrideBtnText}>
                  {mode === 'start' ? 'تأكيد بدء الوردية' : 'تأكيد إنهاء الوردية'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
