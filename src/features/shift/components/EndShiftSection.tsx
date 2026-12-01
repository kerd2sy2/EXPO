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
  { step1: string; step2: string; nextBtn: string; backBtn: string; needOdoHint: string }
> = {
  ar: {
    step1: 'العداد والصورة',
    step2: 'الطلبات والبنزين',
    nextBtn: 'التالي',
    backBtn: 'رجوع',
    needOdoHint: 'أدخل قراءة عداد النهاية والتقط الصورة للمتابعة',
  },
  en: {
    step1: 'Odometer',
    step2: 'Orders & Fuel',
    nextBtn: 'Next',
    backBtn: 'Back',
    needOdoHint: 'Enter end odometer reading and capture photo to continue',
  },
  ur: {
    step1: 'میٹر اور تصویر',
    step2: 'آرڈرز اور ایندھن',
    nextBtn: 'اگلا',
    backBtn: 'واپس',
    needOdoHint: 'آگے بڑھنے کے لیے میٹر کی ریڈنگ اور تصویر درج کریں',
  },
  bn: {
    step1: 'মিটার ও ছবি',
    step2: 'অর্ডার ও জ্বালানি',
    nextBtn: 'পরবর্তী',
    backBtn: 'পেছনে',
    needOdoHint: 'এগিয়ে যেতে মিটার রিডিং এবং ছবি দিন',
  },
};

export const EndShiftSection: React.FC<EndShiftSectionProps> = ({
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

  const centeredMinHeight = Math.max(460, windowHeight - 145);

  return (
    <View style={{ minHeight: isKeyboardOpen ? undefined : centeredMinHeight }}>
      {/* Clean Numbered Milestone Stepper — Pinned at Top (Hidden when odometer is broken) */}
      {!isExemptOdometer ? (
        <View
          style={[
            local.stepperCard,
            {
              flexDirection: rowDir,
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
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
              style={[
                local.nodeLabel,
                { color: step === 1 ? colors.textPrimary : '#16a34a' },
              ]}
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
            style={[local.nodeGroup, { flexDirection: rowDir, opacity: step === 2 || canLeaveOdometer ? 1 : 0.45 }]}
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
              numberOfLines={1}
            >
              {sc.step2}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Centered Card Area */}
      <View
        style={{
          flex: isKeyboardOpen ? 0 : 1,
          justifyContent: isKeyboardOpen ? 'flex-start' : 'center',
        }}
      >
        {!isExemptOdometer && step === 1 ? (
          <EndShiftOdometerStep
            startKmNum={startKmNum}
            endKm={endKm}
            setEndKm={setEndKm}
            endKmImage={endKmImage}
            calculatedDistance={calculatedDistance}
            canGoNext={canLeaveOdometer}
            nextBtnLabel={sc.nextBtn}
            needOdoHint={sc.needOdoHint}
            onTakeOdometerPhoto={onTakeOdometerPhoto}
            onCheckHighDistance={onCheckHighDistance}
            onPreviewPhoto={onPreviewPhoto}
            onScrollToInput={onScrollToInput}
            onNext={handleNext}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
          />
        ) : (
          <>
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

            <View style={[local.navRow, { flexDirection: rowDir }]}>
              {!isExemptOdometer ? (
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={handleBack}
                  disabled={submitting}
                  style={[
                    local.backBtn,
                    {
                      flexDirection: rowDir,
                      borderColor: colors.border,
                      backgroundColor: colors.card,
                    },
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
    marginBottom: 14,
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
  navRow: { alignItems: 'center', gap: 10, marginTop: 14 },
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
