import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData, WorkSession, Language } from '../../../types/delegate';
import { AssignedAppEntry } from '../../../utils/assignedAppsHelper';
import { AAMS_BUTTON_GRADIENT } from '../../../constants/delegateTheme';
import { endShiftStyles as styles } from './endShiftStyles';
import { EndShiftOdometerStep } from './EndShiftOdometerStep';
import { EndShiftOrdersCard } from './EndShiftOrdersCard';
import { SwapVehicleWizardModal } from './SwapVehicleWizardModal';

interface EndShiftSectionProps {
  activeSession: WorkSession;
  elapsedTime?: string;
  formatTimeStr?: (iso?: string) => string;
  isExemptOdometer: boolean;
  startKmNum: number;
  endKm: string;
  setEndKm: (val: string) => void;
  endKmImage: string | null;
  ordersCount: string;
  setOrdersCount: (val: string) => void;
  assignedApps?: AssignedAppEntry[];
  appOrders?: Record<string, string>;
  setAppOrders?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  fuelCost: string;
  setFuelCost: (val: string) => void;
  endNotes: string;
  setEndNotes: (val: string) => void;
  totalApprovedOrdersCount?: number;
  monthlyTarget?: number;
  calculatedDistance: number;
  canEndShift: boolean;
  submitting: boolean;
  onTakeOdometerPhoto: (type: 'start' | 'end') => Promise<void>;
  onEndShift: () => Promise<void>;
  onVehicleSwapped?: (updated: WorkSession) => void;
  employeeId?: string;
  onCheckHighDistance?: (val?: string) => void;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  onScrollToInput?: (yOffset: number) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  t: any;
}

const STEP_COPY: Record<
  Language,
  { step1: string; step2: string; nextBtn: string; backBtn: string; needOdoHint: string }
> = {
  ar: {
    step1: 'العداد والبنزين',
    step2: 'الطلبات',
    nextBtn: 'التالي — إدخال الطلبات',
    backBtn: 'رجوع',
    needOdoHint: 'أدخل قراءة عداد النهاية والتقط الصورة للمتابعة',
  },
  en: {
    step1: 'Odometer & Fuel',
    step2: 'Orders',
    nextBtn: 'Next — Orders',
    backBtn: 'Back',
    needOdoHint: 'Enter end odometer reading and capture photo to continue',
  },
  ur: {
    step1: 'میٹر اور ایندھن',
    step2: 'آرڈرز',
    nextBtn: 'اگلا — آرڈرز',
    backBtn: 'واپس',
    needOdoHint: 'آگے بڑھنے کے لیے میٹر کی ریڈنگ اور تصویر درج کریں',
  },
  bn: {
    step1: 'মিটার ও জ্বালানি',
    step2: 'অর্ডার',
    nextBtn: 'পরবর্তী — অর্ডার',
    backBtn: 'পেছনে',
    needOdoHint: 'এগিয়ে যেতে মিটার রিডিং এবং ছবি দিন',
  },
};

export const EndShiftSection: React.FC<EndShiftSectionProps> = ({
  activeSession,
  isExemptOdometer,
  startKmNum,
  endKm,
  setEndKm,
  endKmImage,
  ordersCount,
  setOrdersCount,
  assignedApps = [],
  appOrders = {},
  setAppOrders,
  fuelCost,
  setFuelCost,
  calculatedDistance,
  canEndShift,
  submitting,
  onTakeOdometerPhoto,
  onEndShift,
  onVehicleSwapped,
  employeeId = '',
  onCheckHighDistance,
  onPreviewPhoto,
  onScrollToInput,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  t,
}) => {
  const ordersInputRef = useRef<any>(null);
  const [step, setStep] = useState<1 | 2>(isExemptOdometer ? 2 : 1);
  const [swapModalOpen, setSwapModalOpen] = useState(false);

  useEffect(() => {
    if (isExemptOdometer) setStep(2);
  }, [isExemptOdometer]);

  const sc = STEP_COPY[lang] || STEP_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const amberIconBg = isDarkMode ? 'rgba(234, 179, 8, 0.16)' : '#fef3c7';
  const canLeaveOdometer = endKm.trim().length > 0 && Boolean(endKmImage);

  const handleNext = () => {
    Keyboard.dismiss();
    if (!canLeaveOdometer) return;
    onCheckHighDistance?.(endKm);
    setStep(2);
    onScrollToInput?.(0);
  };

  const handleBack = () => {
    Keyboard.dismiss();
    setStep(1);
    onScrollToInput?.(0);
  };

  const renderFuelCard = () => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginBottom: 0 }]}>
      <View style={[styles.cardHeaderRow, { flexDirection: rowDir }]}>
        <View style={[styles.rowAligned, { flexDirection: rowDir }]}>
          <View style={[styles.fieldIconBox, { backgroundColor: amberIconBg }]}>
            <MaterialCommunityIcons name="gas-station-outline" size={18} color={iconInk} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t.fuelCostLabel || 'تكلفة الوقود (ر.س)'}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.modernInputBox,
          {
            backgroundColor: colors.inputBg,
            borderColor: colors.inputBorder,
            flexDirection: rowDir,
          },
        ]}
      >
        <TextInput
          style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: alignTxt }]}
          placeholder={t.fuelCostPlaceholder || 'استهلاك البنزين'}
          placeholderTextColor="#94a3b8"
          value={fuelCost}
          onChangeText={(raw) => {
            const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
            setFuelCost(raw.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`).replace(/[^0-9]/g, ''));
          }}
          keyboardType="numeric"
          returnKeyType="done"
        />
        <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.sar || 'ر.س'}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ gap: 12 }}>
      {/* Borderless Clean Top Stepper (Hidden when odometer is broken) */}
      {!isExemptOdometer ? (
        <View style={[local.stepperRow, { flexDirection: rowDir }]}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => step === 2 && handleBack()}
            style={[local.nodeGroup, { flexDirection: rowDir }]}
          >
            <View
              style={[
                local.nodeCircle,
                { backgroundColor: step === 1 ? colors.primary : '#16a34a' },
              ]}
            >
              {step === 2 ? (
                <Ionicons name="checkmark" size={14} color="#ffffff" />
              ) : (
                <Text style={local.nodeNum}>1</Text>
              )}
            </View>
            <Text
              style={[
                local.nodeLabel,
                { color: step === 1 ? colors.textPrimary : '#16a34a' },
              ]}
            >
              {sc.step1}
            </Text>
          </TouchableOpacity>

          <View
            style={[
              local.connector,
              {
                backgroundColor:
                  step === 2 ? '#16a34a' : isDarkMode ? 'rgba(255,255,255,0.14)' : '#cbd5e1',
              },
            ]}
          />

          <TouchableOpacity
            activeOpacity={0.78}
            disabled={!canLeaveOdometer}
            onPress={handleNext}
            style={[
              local.nodeGroup,
              { flexDirection: rowDir, opacity: step === 2 || canLeaveOdometer ? 1 : 0.45 },
            ]}
          >
            <View
              style={[
                local.nodeCircle,
                {
                  backgroundColor:
                    step === 2 ? colors.primary : isDarkMode ? '#27272a' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  local.nodeNum,
                  { color: step === 2 ? '#ffffff' : colors.textSecondary },
                ]}
              >
                2
              </Text>
            </View>
            <Text
              style={[
                local.nodeLabel,
                { color: step === 2 ? colors.textPrimary : colors.textSecondary },
              ]}
            >
              {sc.step2}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* STEP 1: Odometer + Photo Card & Separate Fuel Card */}
      {!isExemptOdometer && step === 1 ? (
        <>
          <EndShiftOdometerStep
            startKmNum={startKmNum}
            endKm={endKm}
            setEndKm={setEndKm}
            endKmImage={endKmImage}
            calculatedDistance={calculatedDistance}
            onTakeOdometerPhoto={onTakeOdometerPhoto}
            onCheckHighDistance={onCheckHighDistance}
            onPreviewPhoto={onPreviewPhoto}
            onScrollToInput={onScrollToInput}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
          />

          {renderFuelCard()}

          <TouchableOpacity
            style={[
              local.primaryBtn,
              canLeaveOdometer
                ? AAMS_BUTTON_GRADIENT
                : { backgroundColor: isDarkMode ? '#27272a' : '#d6d3d1', opacity: 0.65 },
            ]}
            onPress={handleNext}
            disabled={!canLeaveOdometer}
            activeOpacity={0.86}
          >
            <View style={[styles.btnRow, { flexDirection: rowDir }]}>
              <Text style={styles.btnText}>{sc.nextBtn}</Text>
              <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={18} color="#ffffff" />
            </View>
          </TouchableOpacity>

          {!canLeaveOdometer ? (
            <Text style={[local.hintText, { color: colors.textSecondary }]}>{sc.needOdoHint}</Text>
          ) : null}

          {/* Mid-shift Bike Swap Button (keeps shift timer running) */}
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => setSwapModalOpen(true)}
            style={[
              local.swapBtn,
              {
                flexDirection: rowDir,
                backgroundColor: isDarkMode ? 'rgba(234,88,12,0.12)' : '#fff7ed',
                borderColor: colors.primary + '55',
              },
            ]}
          >
            <MaterialCommunityIcons name="motorbike" size={20} color={colors.primary} />
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[local.swapTitle, { color: colors.primary }]}>تغيير الدباب (بدون إنهاء الوردية)</Text>
              <Text style={[local.swapSub, { color: colors.textSecondary }]}>استبدل الدباب مع استمرار نفس وقت الوردية</Text>
            </View>
            <Ionicons name="swap-horizontal" size={18} color={colors.primary} />
          </TouchableOpacity>
        </>
      ) : (
        /* STEP 2 (or direct screen if odometer is broken): Orders Card (+ Fuel Card if odometer broken) */
        <>
          <EndShiftOrdersCard
            assignedApps={assignedApps}
            ordersCount={ordersCount}
            setOrdersCount={setOrdersCount}
            appOrders={appOrders}
            setAppOrders={setAppOrders}
            ordersInputRef={ordersInputRef}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            t={t}
          />

          {isExemptOdometer ? renderFuelCard() : null}

          <View style={[local.navRow, { flexDirection: rowDir }]}>
            {!isExemptOdometer ? (
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleBack}
                disabled={submitting}
                style={[
                  local.backBtn,
                  { flexDirection: rowDir, borderColor: colors.border, backgroundColor: colors.card },
                ]}
              >
                <Ionicons
                  name={isRTL ? 'arrow-forward' : 'arrow-back'}
                  size={17}
                  color={colors.textPrimary}
                />
                <Text style={[local.backBtnText, { color: colors.textPrimary }]}>{sc.backBtn}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[
                styles.actionSubmitBtn,
                local.flexSubmitBtn,
                {
                  backgroundColor: canEndShift ? '#ef4444' : isDarkMode ? '#27272a' : '#d6d3d1',
                  opacity: canEndShift && !submitting ? 1 : 0.65,
                },
              ]}
              onPress={onEndShift}
              disabled={!canEndShift || submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                  <ActivityIndicator color="#ffffff" size="small" />
                  <Text style={[styles.btnText, { marginHorizontal: 8 }]}>
                    {t.savingEndBtn || 'جاري الحفظ...'}
                  </Text>
                </View>
              ) : (
                <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                  <Ionicons name="stop" size={18} color="#ffffff" />
                  <Text style={styles.btnText}>{t.confirmEndBtn || 'إنهاء الدوام'}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

      <SwapVehicleWizardModal
        visible={swapModalOpen}
        activeSession={activeSession}
        employeeId={employeeId || String(activeSession?.employee_id || '')}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
        t={t}
        onSwapped={(updated) => {
          setEndKm('');
          onVehicleSwapped?.(updated);
        }}
        onClose={() => setSwapModalOpen(false)}
      />
    </View>
  );
};

const local = StyleSheet.create({
  stepperRow: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nodeGroup: { alignItems: 'center', gap: 7 },
  nodeCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeNum: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
  nodeLabel: { fontSize: 13, fontWeight: '800' },
  connector: { flex: 1, height: 2, borderRadius: 999 },
  primaryBtn: { height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  hintText: { fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  navRow: { alignItems: 'center', gap: 10 },
  flexSubmitBtn: { flex: 1, marginTop: 0, height: 52 },
  backBtn: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backBtnText: { fontSize: 13.5, fontWeight: '700' },
  swapBtn: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 10,
  },
  swapTitle: { fontSize: 13.5, fontWeight: '800' },
  swapSub: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
});
