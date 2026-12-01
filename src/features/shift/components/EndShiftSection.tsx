import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  Platform,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData, WorkSession, Language } from '../../../types/delegate';
import { AssignedAppEntry } from '../../../utils/assignedAppsHelper';
import { formatBikePlateForDisplay } from '../../../utils/plateUtils';
import { AAMS_BUTTON_GRADIENT } from '../../../constants/delegateTheme';
import { endShiftStyles as styles } from './endShiftStyles';
import { EndShiftOdometerStep } from './EndShiftOdometerStep';
import { EndShiftOrdersCard } from './EndShiftOrdersCard';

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
  {
    step1: string;
    step2: string;
    nextBtn: string;
    backBtn: string;
    needOdoHint: string;
    activeShift: string;
    startedAt: string;
  }
> = {
  ar: {
    step1: 'العداد والصورة',
    step2: 'الطلبات والبنزين',
    nextBtn: 'التالي',
    backBtn: 'رجوع',
    needOdoHint: 'أدخل قراءة عداد النهاية والتقط الصورة للمتابعة',
    activeShift: 'الوردية النشطة',
    startedAt: 'بدأت',
  },
  en: {
    step1: 'Odometer',
    step2: 'Orders & Fuel',
    nextBtn: 'Next',
    backBtn: 'Back',
    needOdoHint: 'Enter end odometer reading and capture photo to continue',
    activeShift: 'Active Shift',
    startedAt: 'Started',
  },
  ur: {
    step1: 'میٹر اور تصویر',
    step2: 'آرڈرز اور ایندھن',
    nextBtn: 'اگلا',
    backBtn: 'واپس',
    needOdoHint: 'آگے بڑھنے کے لیے میٹر کی ریڈنگ اور تصویر درج کریں',
    activeShift: 'فعال شفٹ',
    startedAt: 'آغاز',
  },
  bn: {
    step1: 'মিটার ও ছবি',
    step2: 'অর্ডার ও জ্বালানি',
    nextBtn: 'পরবর্তী',
    backBtn: 'পেছনে',
    needOdoHint: 'এগিয়ে যেতে মিটার রিডিং এবং ছবি দিন',
    activeShift: 'সক্রিয় শিফট',
    startedAt: 'শুরু',
  },
};

export const EndShiftSection: React.FC<EndShiftSectionProps> = ({
  activeSession,
  elapsedTime,
  formatTimeStr,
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
  const fuelInputRef = useRef<any>(null);
  const { height: windowHeight } = useWindowDimensions();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(isExemptOdometer ? 2 : 1);

  useEffect(() => {
    if (isExemptOdometer) setStep(2);
  }, [isExemptOdometer]);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, () => setIsKeyboardOpen(true));
    const subHide = Keyboard.addListener(hideEv, () => {
      setIsKeyboardOpen(false);
      onScrollToInput?.(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [onScrollToInput]);

  const sc = STEP_COPY[lang] || STEP_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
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

  const pageMinHeight = Math.max(480, windowHeight - 135);
  const plateDisplay = activeSession?.motorcycle_number
    ? formatBikePlateForDisplay(activeSession.motorcycle_number, lang)
    : '';
  const startTimeDisplay = activeSession?.start_time && formatTimeStr
    ? formatTimeStr(activeSession.start_time)
    : '';

  return (
    <View
      style={{
        minHeight: isKeyboardOpen ? undefined : pageMinHeight,
        justifyContent: isKeyboardOpen ? 'flex-start' : 'space-between',
        gap: 14,
      }}
    >
      {/* Top Content Stack: Stepper + Compact Active Shift Strip + Active Step Card */}
      <View style={{ gap: 12 }}>
        {/* 1. Numbered Milestone Stepper (Hidden when odometer is broken) */}
        {!isExemptOdometer ? (
          <View
            style={[
              local.stepperCard,
              { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => step === 2 && handleBack()}
              style={[local.nodeGroup, { flexDirection: rowDir }]}
            >
              <View
                style={[
                  local.nodeCircle,
                  {
                    backgroundColor: step === 1 ? colors.primary : '#16a34a',
                    borderColor: step === 1 ? `${colors.primary}38` : '#16a34a35',
                  },
                ]}
              >
                {step === 2 ? (
                  <Ionicons name="checkmark" size={14} color="#ffffff" />
                ) : (
                  <Text style={local.nodeNum}>1</Text>
                )}
              </View>
              <Text
                style={[local.nodeLabel, { color: step === 1 ? colors.textPrimary : '#16a34a' }]}
                numberOfLines={1}
              >
                {sc.step1}
              </Text>
            </TouchableOpacity>

            <View
              style={[
                local.connector,
                {
                  backgroundColor:
                    step === 2 ? '#16a34a' : isDarkMode ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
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
                    borderColor: step === 2 ? `${colors.primary}38` : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[local.nodeNum, { color: step === 2 ? '#ffffff' : colors.textSecondary }]}
                >
                  2
                </Text>
              </View>
              <Text
                style={[
                  local.nodeLabel,
                  { color: step === 2 ? colors.textPrimary : colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {sc.step2}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* 2. Compact Live Active Shift Strip (Provides real shift context & balanced visual weight) */}
        <View
          style={[
            local.shiftStrip,
            { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[local.shiftStripLeft, { flexDirection: rowDir }]}>
            <View style={local.liveDot} />
            <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[local.shiftStripTitle, { color: colors.textPrimary }]}>
                {sc.activeShift}
              </Text>
              <Text style={[local.shiftStripSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {startTimeDisplay ? `${sc.startedAt} ${startTimeDisplay}` : ''}
                {startTimeDisplay && plateDisplay ? '  •  ' : ''}
                {plateDisplay}
              </Text>
            </View>
          </View>

          {elapsedTime ? (
            <View
              style={[
                local.timerBadge,
                {
                  flexDirection: rowDir,
                  backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.16)' : '#fef2f2',
                },
              ]}
            >
              <Ionicons name="time-outline" size={14} color="#ef4444" />
              <Text style={local.timerText}>{elapsedTime}</Text>
            </View>
          ) : null}
        </View>

        {/* 3. Active Step Card */}
        {!isExemptOdometer && step === 1 ? (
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
        ) : (
          <EndShiftOrdersCard
            assignedApps={assignedApps}
            ordersCount={ordersCount}
            setOrdersCount={setOrdersCount}
            appOrders={appOrders}
            setAppOrders={setAppOrders}
            fuelCost={fuelCost}
            setFuelCost={setFuelCost}
            ordersInputRef={ordersInputRef}
            fuelInputRef={fuelInputRef}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            t={t}
          />
        )}
      </View>

      {/* Bottom Anchored CTA Area — Zero Empty Void! */}
      <View style={local.bottomCtaWrap}>
        {!isExemptOdometer && step === 1 ? (
          <>
            {!canLeaveOdometer ? (
              <Text style={[local.hintText, { color: colors.textSecondary }]}>{sc.needOdoHint}</Text>
            ) : null}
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
          </>
        ) : (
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
        )}
      </View>
    </View>
  );
};

const local = StyleSheet.create({
  stepperCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nodeGroup: { alignItems: 'center', gap: 7 },
  nodeCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeNum: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
  nodeLabel: { fontSize: 12.5, fontWeight: '800' },
  connector: { flex: 1, height: 2.5, borderRadius: 999 },
  shiftStrip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  shiftStripLeft: { flex: 1, minWidth: 0, alignItems: 'center', gap: 10 },
  liveDot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: '#ef4444' },
  shiftStripTitle: { fontSize: 13, fontWeight: '800' },
  shiftStripSub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  timerBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    alignItems: 'center',
    gap: 4,
  },
  timerText: { color: '#ef4444', fontSize: 12, fontWeight: '900' },
  bottomCtaWrap: { gap: 8, paddingBottom: 6 },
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
});
