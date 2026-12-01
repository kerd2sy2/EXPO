import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { operationsApi, VehicleItem } from '../../../../services/shift/operations';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { shiftSwapService } from '../../../../features/shift/services/shiftSwapService';

interface QuickShiftSwapCardProps {
  delegate: DelegateWithStatus;
  vehicles: VehicleItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSwapped: () => void;
}

export const QuickShiftSwapCard: React.FC<QuickShiftSwapCardProps> = ({
  delegate,
  vehicles,
  colors,
  isDarkMode,
  isRTL,
  onSwapped,
}) => {
  const [oldEndKm, setOldEndKm] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newVehicleType, setNewVehicleType] = useState('motorcycle');
  const [newStartKm, setNewStartKm] = useState('');
  const [lastKnownNewKm, setLastKnownNewKm] = useState<number | null>(null);
  const [loadingNewKm, setLoadingNewKm] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [plateSearch, setPlateSearch] = useState('');
  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const oldPlate = (delegate.active_motorcycle || delegate.motorcycle_number || '').trim();
  const oldStartKm = Number(delegate.start_km || 0);

  useEffect(() => {
    const digits = toEnglishDigits(plateSearch).replace(/\D/g, '');
    if (!pickerOpen || digits.length < 3) {
      setRemoteVehicles([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      operationsApi.searchVehiclesByPlate(digits).then((list) => {
        if (active) setRemoteVehicles(list);
      });
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pickerOpen, plateSearch]);

  const filteredVehicles = useMemo(() => {
    const q = toEnglishDigits(plateSearch).trim().toLowerCase();
    const qCompact = q.replace(/\s+/g, '');
    const seen = new Set<string>();
    const out: VehicleItem[] = [];
    for (const v of [...vehicles, ...remoteVehicles]) {
      const p = (v.plate_number || '').trim();
      const k = toEnglishDigits(p).replace(/\s+/g, '').toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      if (!q || toEnglishDigits(p).toLowerCase().includes(q) || k.includes(qCompact)) {
        out.push(v);
      }
    }
    return out.slice(0, 35);
  }, [vehicles, remoteVehicles, plateSearch]);

  const handleSelectNewBike = async (v: VehicleItem) => {
    const clean = v.plate_number.trim();
    const normOld = toEnglishDigits(oldPlate).replace(/\s+/g, '').toLowerCase();
    const normNew = toEnglishDigits(clean).replace(/\s+/g, '').toLowerCase();
    if (normOld && normNew === normOld) {
      showBottomAlert({ type: 'warning', title: 'نفس الدباب', message: 'اختر دباباً مختلفاً عن الدباب الحالي للمندوب.' });
      return;
    }
    setNewPlate(clean);
    setNewVehicleType(v.type || 'motorcycle');
    setPickerOpen(false);
    setPlateSearch('');
    setLoadingNewKm(true);
    const info = await shiftSwapService.fetchBikeLastKm(delegate.id, clean);
    const bestKm = info.lastKm > 0 ? info.lastKm : Number(v.current_km || 0);
    setLastKnownNewKm(bestKm);
    setNewStartKm(bestKm > 0 ? String(bestKm) : '');
    setLoadingNewKm(false);
  };

  const handleConfirm = async () => {
    if (submitting) return;
    const oldVal = Number(toEnglishDigits(oldEndKm));
    const newVal = Number(toEnglishDigits(newStartKm));
    if (!oldEndKm.trim() || isNaN(oldVal) || oldVal <= 0) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'أدخل عداد الإرجاع للدباب القديم.' });
      return;
    }
    if (oldVal < oldStartKm) {
      showBottomAlert({
        type: 'warning',
        title: 'قراءة غير صحيحة',
        message: `عداد الإرجاع (${oldVal}) أقل من عداد البداية (${oldStartKm}).`,
      });
      return;
    }
    if (!newPlate.trim()) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'يرجى اختيار الدباب الجديد أولاً.' });
      return;
    }
    if (!newStartKm.trim() || isNaN(newVal) || newVal < 0) {
      showBottomAlert({ type: 'warning', title: 'بيانات مطلوبة', message: 'يرجى إدخال عداد البداية للدباب الجديد.' });
      return;
    }

    try {
      setSubmitting(true);
      await shiftSwapService.swapVehicle({
        employeeId: delegate.id,
        oldEndKm: oldVal,
        newMotorcycleNumber: newPlate.trim(),
        newVehicleType,
        newStartKm: newVal,
        reason: 'تبديل دباب بواسطة المشرف من إدارة الشفت',
        asSupervisor: true,
      });
      onSwapped();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: 'تم تغيير الدباب',
          message: `تم إغلاق عداد (${oldPlate || 'القديم'}) على ${oldVal} كم وتحويل (${delegate.name}) إلى الدباب (${newPlate.trim()}) مع استمرار وقت الشفت.`,
        });
      }, 150);
    } catch (e: any) {
      showBottomAlert({ type: 'error', title: 'تعذر تغيير الدباب', message: e?.message || 'حدث خطأ أثناء تنفيذ التبديل.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      {/* 1. Close Old Bike Odometer */}
      <View style={[st.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[st.headRow, { flexDirection: rowDir }]}>
          <MaterialCommunityIcons name="motorbike" size={19} color="#ef4444" />
          <Text style={[st.cardTitle, { color: colors.textPrimary }]}>1. إغلاق الدباب الحالي ({oldPlate || 'غير محدد'})</Text>
        </View>
        <Text style={[st.meta, { color: colors.textSecondary, textAlign: alignTxt }]}>
          عداد البداية المسجّل: {oldStartKm} كم
        </Text>
        <TextInput
          style={[st.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
          keyboardType="numeric"
          placeholder={`أدخل عداد الإرجاع (>= ${oldStartKm})`}
          placeholderTextColor="#94a3b8"
          value={oldEndKm}
          onChangeText={(v) => setOldEndKm(toEnglishDigits(v).replace(/[^0-9]/g, ''))}
        />
      </View>

      {/* 2. Pick New Bike & Confirm/Edit Its Odometer */}
      <View style={[st.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[st.headRow, { flexDirection: rowDir }]}>
          <MaterialCommunityIcons name="motorbike" size={19} color={colors.primary} />
          <Text style={[st.cardTitle, { color: colors.textPrimary }]}>2. اختيار الدباب الجديد وعداده</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setPickerOpen((p) => !p)}
          style={[st.pickerTrigger, { flexDirection: rowDir, backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
        >
          <Text style={[st.pickerText, { color: newPlate ? colors.textPrimary : '#94a3b8' }]}>
            {newPlate || 'اضغط لاختيار الدباب الجديد...'}
          </Text>
          <Ionicons name={pickerOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        {pickerOpen && (
          <View style={[st.pickerList, { borderColor: colors.border, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc' }]}>
            <TextInput
              style={[st.searchInput, { color: colors.textPrimary, borderColor: colors.border, textAlign: alignTxt }]}
              placeholder="ابحث برقم اللوحة (3 أرقام فأكثر)..."
              placeholderTextColor="#94a3b8"
              value={plateSearch}
              onChangeText={setPlateSearch}
            />
            {filteredVehicles.slice(0, 12).map((v) => (
              <TouchableOpacity
                key={v.id || v.plate_number}
                onPress={() => handleSelectNewBike(v)}
                style={[st.vehRow, { flexDirection: rowDir, borderBottomColor: colors.border }]}
              >
                <Text style={[st.vehPlate, { color: colors.textPrimary }]}>{v.plate_number}</Text>
                {v.current_km ? <Text style={[st.vehKm, { color: colors.textSecondary }]}>{v.current_km} كم</Text> : null}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {Boolean(newPlate) && (
          <View style={{ gap: 6, marginTop: 4 }}>
            <View style={[st.kmMetaRow, { flexDirection: rowDir }]}>
              <Text style={[st.meta, { color: colors.textSecondary }]}>
                عداد بداية الدباب الجديد (قابل للتعديل):
              </Text>
              {loadingNewKm ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : lastKnownNewKm !== null ? (
                <Text style={[st.lastKmTag, { color: colors.primary }]}>آخر عداد: {lastKnownNewKm}</Text>
              ) : null}
            </View>
            <TextInput
              style={[st.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
              keyboardType="numeric"
              placeholder="عداد بداية الدباب الجديد"
              placeholderTextColor="#94a3b8"
              value={newStartKm}
              onChangeText={(v) => setNewStartKm(toEnglishDigits(v).replace(/[^0-9]/g, ''))}
            />
          </View>
        )}
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        disabled={submitting}
        onPress={handleConfirm}
        style={[st.submitBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 }]}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={st.submitText}>تأكيد تغيير الدباب للمندوب</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const st = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  headRow: { alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  meta: { fontSize: 12, fontWeight: '600' },
  input: { height: 48, borderRadius: 13, borderWidth: 1, paddingHorizontal: 14, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  pickerTrigger: { height: 48, borderRadius: 13, borderWidth: 1, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'space-between' },
  pickerText: { fontSize: 14, fontWeight: '700' },
  pickerList: { borderRadius: 13, borderWidth: 1, padding: 8, gap: 4 },
  searchInput: { height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, fontSize: 13.5, fontWeight: '600', marginBottom: 4 },
  vehRow: { paddingVertical: 9, paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'space-between' },
  vehPlate: { fontSize: 14, fontWeight: '800' },
  vehKm: { fontSize: 12, fontWeight: '600' },
  kmMetaRow: { alignItems: 'center', justifyContent: 'space-between' },
  lastKmTag: { fontSize: 12, fontWeight: '800' },
  submitBtn: { height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
});
