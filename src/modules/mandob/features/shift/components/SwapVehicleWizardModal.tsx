import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, WorkSession, Language } from '../../../../../types/delegate';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { operationsApi, VehicleItem } from '../../../../../services/shift/operations';
import { PlateScannerModal, PlateResultData } from '../../../../../features/plate-scanner';
import { showBottomAlert } from '../../../../../components/modals/common/ActionAlert';
import { shiftSwapService } from '../../../../../shared/services/shiftSwapService';

interface SwapVehicleScreenProps {
  activeSession: WorkSession;
  employeeId: string;
  topOffset?: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  t?: any;
  onSwapped: (updated: WorkSession) => void;
  onClose: () => void;
}

export const SwapVehicleScreen: React.FC<SwapVehicleScreenProps> = ({
  activeSession,
  employeeId,
  topOffset = 0,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  t,
  onSwapped,
  onClose,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [oldEndKm, setOldEndKm] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newVehicleType, setNewVehicleType] = useState('motorcycle');
  const [newPlateImage, setNewPlateImage] = useState('');
  const [newStartKm, setNewStartKm] = useState('');
  const [fetchedLastKm, setFetchedLastKm] = useState<number | null>(null);
  const [loadingLastKm, setLoadingLastKm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [plateSearch, setPlateSearch] = useState('');
  const [branchVehicles, setBranchVehicles] = useState<VehicleItem[]>([]);
  const [remoteVehicles, setRemoteVehicles] = useState<VehicleItem[]>([]);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const oldPlate = String(activeSession?.motorcycle_number || '').trim();
  const oldStartKm = Number(activeSession?.start_km || 0);

  useEffect(() => {
    operationsApi.getVehicles().then(setBranchVehicles).catch(() => {});
  }, []);

  useEffect(() => {
    const digits = toEnglishDigits(plateSearch).replace(/\D/g, '');
    if (step !== 2 || digits.length < 3) {
      setRemoteVehicles([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      operationsApi.searchVehiclesByPlate(digits).then((list) => {
        if (active) setRemoteVehicles(list);
      });
    }, 240);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [step, plateSearch]);

  const filteredVehicles = useMemo(() => {
    const q = toEnglishDigits(plateSearch).trim().toLowerCase();
    const qCompact = q.replace(/\s+/g, '');
    const seen = new Set<string>();
    const out: VehicleItem[] = [];
    for (const v of [...branchVehicles, ...remoteVehicles]) {
      const p = (v.plate_number || '').trim();
      const k = toEnglishDigits(p).replace(/\s+/g, '').toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      if (!q || toEnglishDigits(p).toLowerCase().includes(q) || k.includes(qCompact)) {
        out.push(v);
      }
    }
    return out.slice(0, 40);
  }, [branchVehicles, remoteVehicles, plateSearch]);

  const handleGoStep2 = () => {
    const val = Number(toEnglishDigits(oldEndKm));
    if (!oldEndKm.trim() || isNaN(val) || val <= 0) {
      showBottomAlert({ type: 'warning', title: 'أدخل العداد', message: 'يرجى كتابة عداد النهاية للدباب الحالي أولاً.' });
      return;
    }
    if (val < oldStartKm) {
      showBottomAlert({
        type: 'warning',
        title: 'قراءة غير صحيحة',
        message: `عداد النهاية (${val}) لا يمكن أن يكون أقل من عداد البداية (${oldStartKm}).`,
      });
      return;
    }
    setStep(2);
  };

  const selectNewBikeAndLoadKm = async (plate: string, vType = 'motorcycle', plateImg = '') => {
    const clean = plate.trim();
    const normOld = toEnglishDigits(oldPlate).replace(/\s+/g, '').toLowerCase();
    const normNew = toEnglishDigits(clean).replace(/\s+/g, '').toLowerCase();
    if (normOld && normNew === normOld) {
      showBottomAlert({
        type: 'warning',
        title: 'نفس الدباب الحالي',
        message: 'الدباب الذي اخترته هو نفس الدباب الحالي في الوردية. اختر دباباً مختلفاً.',
      });
      return;
    }
    setNewPlate(clean);
    setNewVehicleType(vType);
    if (plateImg) setNewPlateImage(plateImg);
    setStep(3);
    setLoadingLastKm(true);
    const info = await shiftSwapService.fetchBikeLastKm(employeeId, clean);
    setFetchedLastKm(info.lastKm);
    setNewStartKm(info.lastKm > 0 ? String(info.lastKm) : '');
    setLoadingLastKm(false);
  };

  const handleScannedPlate = async (_uri: string, base64: string, data?: PlateResultData) => {
    setScannerOpen(false);
    const scanned = (data?.full_plate || `${data?.digits || ''} ${data?.letters || ''}`).trim();
    if (!scanned) {
      showBottomAlert({ type: 'warning', title: 'لم يتم قراءة اللوحة', message: 'جرب التصوير مرة أخرى أو ابحث برقم اللوحة.' });
      return;
    }
    const imgData = base64 ? (base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`) : '';
    await selectNewBikeAndLoadKm(scanned, 'motorcycle', imgData);
  };

  const handleConfirmSwap = async () => {
    if (submitting) return;
    const oldVal = Number(toEnglishDigits(oldEndKm)) || 0;
    const newVal = Number(toEnglishDigits(newStartKm));
    if (!newPlate.trim()) {
      showBottomAlert({ type: 'warning', title: 'بيانات ناقصة', message: 'يرجى اختيار الدباب الجديد.' });
      return;
    }
    if (!newStartKm.trim() || isNaN(newVal) || newVal < 0) {
      showBottomAlert({ type: 'warning', title: 'أدخل عداد الدباب الجديد', message: 'يرجى التأكد من عداد البداية للدباب الجديد.' });
      return;
    }

    try {
      setSubmitting(true);
      const updated = await shiftSwapService.swapVehicle({
        employeeId,
        oldEndKm: oldVal,
        newMotorcycleNumber: newPlate.trim(),
        newVehicleType,
        newStartKm: newVal,
        newPlateImage,
      });
      onSwapped(updated);
      onClose();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: 'تم تغيير الدباب بنجاح',
          message: `أنت الآن على الدباب (${newPlate.trim()}) ووقت ورديتك مستمر كما هو.`,
        });
      }, 150);
    } catch (e: any) {
      showBottomAlert({
        type: 'error',
        title: 'تعذر تغيير الدباب',
        message: e?.message || 'حدث خطأ أثناء تبديل الدباب. حاول مرة أخرى.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[s.root, { backgroundColor: 'transparent', paddingTop: topOffset }]}>
      {/* Step Header Row & Progress Bar */}
      <View style={[s.stepMetaRow, { flexDirection: rowDir }]}>
        <Text style={[s.stepMetaText, { color: colors.textSecondary }]}>
          الخطوة {step} من 3 — الوقت مستمر كما هو
        </Text>
        {step > 1 ? (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setStep((step - 1) as 1 | 2)}
            style={[s.prevStepBtn, { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={15} color={colors.textPrimary} />
            <Text style={[s.prevStepText, { color: colors.textPrimary }]}>السابق</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={[s.stepBar, { flexDirection: rowDir }]}>
        {[1, 2, 3].map((n) => (
          <View
            key={n}
            style={[
              s.stepSeg,
              {
                backgroundColor:
                  n <= step
                    ? colors.primary
                    : isDarkMode
                    ? 'rgba(255,255,255,0.12)'
                    : 'rgba(255,255,255,0.65)',
              },
            ]}
          />
        ))}
      </View>

      <ScrollView
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
      >
          {step === 1 && (
            <View style={s.section}>
              <View style={[s.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[s.infoLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>الدباب الحالي</Text>
                <Text style={[s.bigPlate, { color: colors.textPrimary, textAlign: alignTxt }]}>{oldPlate || 'غير محدد'}</Text>
                <Text style={[s.infoHint, { color: colors.textSecondary, textAlign: alignTxt }]}>
                  عداد البداية المسجّل: {oldStartKm} كم
                </Text>
              </View>

              <Text style={[s.stepHeading, { color: colors.textPrimary, textAlign: alignTxt }]}>
                1. اكتب عداد النهاية للدباب الحالي
              </Text>
              <TextInput
                style={[s.bigInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                keyboardType="numeric"
                placeholder={`أكبر من ${oldStartKm}`}
                placeholderTextColor="#94a3b8"
                value={oldEndKm}
                onChangeText={(v) => setOldEndKm(toEnglishDigits(v).replace(/[^0-9]/g, ''))}
              />

              <TouchableOpacity style={[s.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleGoStep2} activeOpacity={0.85}>
                <Text style={s.primaryBtnText}>التالي: اختيار الدباب الجديد</Text>
                <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View style={s.section}>
              <Text style={[s.stepHeading, { color: colors.textPrimary, textAlign: alignTxt }]}>
                2. صوّر لوحة الدباب الجديد أو ابحث عنها
              </Text>

              <TouchableOpacity
                style={[s.scanBtn, { backgroundColor: colors.primary }]}
                onPress={() => setScannerOpen(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="camera" size={22} color="#ffffff" />
                <Text style={s.primaryBtnText}>تصوير لوحة الدباب الجديد بالكاميرا</Text>
              </TouchableOpacity>

              <View style={[s.searchBox, { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border }]}>
                <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
                <TextInput
                  style={[s.searchInput, { color: colors.textPrimary, textAlign: alignTxt }]}
                  placeholder="أو ابحث برقم اللوحة (3 أرقام فأكثر)..."
                  placeholderTextColor="#94a3b8"
                  value={plateSearch}
                  onChangeText={setPlateSearch}
                />
              </View>

              <View style={{ gap: 8 }}>
                {filteredVehicles.map((v) => (
                  <TouchableOpacity
                    key={v.id || v.plate_number}
                    activeOpacity={0.8}
                    onPress={() => selectNewBikeAndLoadKm(v.plate_number, v.type || 'motorcycle')}
                    style={[s.bikeItem, { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border }]}
                  >
                    <MaterialCommunityIcons name="motorbike" size={20} color={colors.primary} />
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={[s.bikePlate, { color: colors.textPrimary }]}>{v.plate_number}</Text>
                      {v.current_km ? (
                        <Text style={[s.bikeMeta, { color: colors.textSecondary }]}>آخر عداد: {v.current_km} كم</Text>
                      ) : null}
                    </View>
                    <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={s.section}>
              <View style={[s.infoCard, { backgroundColor: colors.card, borderColor: colors.primary + '55' }]}>
                <Text style={[s.infoLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>الدباب الجديد</Text>
                <Text style={[s.bigPlate, { color: colors.primary, textAlign: alignTxt }]}>{newPlate}</Text>
                {loadingLastKm ? (
                  <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 6 }} />
                ) : (
                  <Text style={[s.infoHint, { color: colors.textSecondary, textAlign: alignTxt }]}>
                    آخر عداد مسجّل في النظام: {fetchedLastKm ?? 0} كم (يمكنك التعديل لو الشاشة مختلفة)
                  </Text>
                )}
              </View>

              <Text style={[s.stepHeading, { color: colors.textPrimary, textAlign: alignTxt }]}>
                3. تأكد من عداد البداية للدباب الجديد
              </Text>
              <TextInput
                style={[s.bigInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                keyboardType="numeric"
                placeholder="عداد البداية للدباب الجديد"
                placeholderTextColor="#94a3b8"
                value={newStartKm}
                onChangeText={(v) => setNewStartKm(toEnglishDigits(v).replace(/[^0-9]/g, ''))}
              />

              <View style={[s.timerNote, { flexDirection: rowDir }]}>
                <Ionicons name="time-outline" size={18} color="#15803d" />
                <Text style={s.timerNoteText}>وقت ورديتك الحالي سيستمر كما هو بدون تصفير أو إنهاء.</Text>
              </View>

              <TouchableOpacity
                style={[s.primaryBtn, { backgroundColor: '#10b981', opacity: submitting ? 0.7 : 1 }]}
                onPress={handleConfirmSwap}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-done-circle" size={20} color="#ffffff" />
                    <Text style={s.primaryBtnText}>تأكيد تغيير الدباب والمتابعة</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

      <PlateScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleScannedPlate}
        isDarkMode={isDarkMode}
        lang={lang}
        t={t}
        isRTL={isRTL}
      />
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  stepMetaRow: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6, alignItems: 'center', justifyContent: 'space-between' },
  stepMetaText: { fontSize: 12.5, fontWeight: '700' },
  prevStepBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1, alignItems: 'center', gap: 4 },
  prevStepText: { fontSize: 12, fontWeight: '800' },
  stepBar: { paddingHorizontal: 16, paddingBottom: 6, gap: 8 },
  stepSeg: { flex: 1, height: 4, borderRadius: 999 },
  body: { padding: 16, paddingBottom: 40 },
  section: { gap: 14 },
  infoCard: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 4 },
  infoLabel: { fontSize: 12, fontWeight: '700' },
  bigPlate: { fontSize: 20, fontWeight: '900' },
  infoHint: { fontSize: 12.5, fontWeight: '600', marginTop: 4 },
  stepHeading: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  bigInput: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 0,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  primaryBtn: { height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  scanBtn: { height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
  searchBox: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600' },
  bikeItem: { borderRadius: 14, borderWidth: 1, padding: 13, alignItems: 'center', gap: 10 },
  bikePlate: { fontSize: 15, fontWeight: '800' },
  bikeMeta: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  timerNote: { backgroundColor: '#dcfce7', borderRadius: 14, padding: 12, alignItems: 'center', gap: 8 },
  timerNoteText: { flex: 1, color: '#166534', fontSize: 12.5, fontWeight: '700', textAlign: 'right' },
});
