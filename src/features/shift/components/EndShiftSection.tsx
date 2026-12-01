import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
    nextBtn: 'التالي — الطلبات والبنزين',
    backBtn: 'رجوع للعداد',
    needOdoHint: 'أدخل قراءة عداد النهاية والتقط الصورة للمتابعة',
  },
  en: {
    step1: 'Odometer & Photo',
    step2: 'Orders & Fuel',
    nextBtn: 'Next — Orders & Fuel',
    backBtn: 'Back to Odometer',
    needOdoHint: 'Enter end odometer reading and capture photo to continue',
  },
  ur: {
    step1: 'میٹر اور تصویر',
    step2: 'آرڈرز اور ایندھن',
    nextBtn: 'اگلا — آرڈرز اور ایندھن',
    backBtn: 'میٹر پر واپس',
    needOdoHint: 'آگے بڑھنے کے لیے میٹر کی ریڈنگ اور تصویر درج کریں',
  },
  bn: {
    step1: 'মিটার ও ছবি',
    step2: 'অর্ডার ও জ্বালানি',
    nextBtn: 'পরবর্তী — অর্ডার ও জ্বালানি',
    backBtn: 'মিটারে ফিরুন',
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
  const ordersCardYRef = useRef<number>(0);
  const [step, setStep] = useState<1 | 2>(isExemptOdometer ? 2 : 1);

  useEffect(() => {
    if (isExemptOdometer) setStep(2);
  }, [isExemptOdometer]);

  useEffect(() => {
    if (step !== 2) return;
    const timer = setTimeout(() => {
      ordersInputRef.current?.focus?.();
    }, 180);
    return () => clearTimeout(timer);
  }, [step]);

  const sc = STEP_COPY[lang] || STEP_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const amberIconBg = isDarkMode ? 'rgba(234, 179, 8, 0.16)' : '#fef3c7';
  const canGoNext = endKm.trim().length > 0 && Boolean(endKmImage);

  const handleNextStep = () => {
    if (!canGoNext) return;
    onCheckHighDistance?.(endKm);
    setStep(2);
    onScrollToInput?.(0);
  };

  return (
    <View>
      {!isExemptOdometer ? (
        <View style={[local.stepperRow, { flexDirection: rowDir }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setStep(1)}
            style={[
              local.stepPill,
              {
                flexDirection: rowDir,
                backgroundColor:
                  step === 1 ? colors.primary : isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7',
                borderColor: step === 1 ? colors.primary : '#16a34a55',
              },
            ]}
          >
            <View
              style={[
                local.stepNumCircle,
                { backgroundColor: step === 1 ? 'rgba(255,255,255,0.22)' : '#16a34a' },
              ]}
            >
              {step === 2 ? (
                <Ionicons name="checkmark" size={13} color="#ffffff" />
              ) : (
                <Text style={local.stepNumText}>1</Text>
              )}
            </View>
            <Text
              style={[
                local.stepLabel,
                { color: step === 1 ? '#ffffff' : isDarkMode ? '#86efac' : '#15803d' },
              ]}
              numberOfLines={1}
            >
              {sc.step1}
            </Text>
          </TouchableOpacity>

          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textSecondary} />

          <TouchableOpacity
            activeOpacity={0.8}
            disabled={!canGoNext}
            onPress={handleNextStep}
            style={[
              local.stepPill,
              {
                flexDirection: rowDir,
                backgroundColor:
                  step === 2 ? colors.primary : isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                borderColor: step === 2 ? colors.primary : colors.border,
                opacity: step === 2 || canGoNext ? 1 : 0.55,
              },
            ]}
          >
            <View
              style={[
                local.stepNumCircle,
                {
                  backgroundColor:
                    step === 2 ? 'rgba(255,255,255,0.22)' : isDarkMode ? '#334155' : '#cbd5e1',
                },
              ]}
            >
              <Text style={[local.stepNumText, { color: step === 2 ? '#ffffff' : colors.textPrimary }]}>2</Text>
            </View>
            <Text
              style={[local.stepLabel, { color: step === 2 ? '#ffffff' : colors.textSecondary }]}
              numberOfLines={1}
            >
              {sc.step2}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!isExemptOdometer && step === 1 ? (
        <EndShiftOdometerStep
          startKmNum={startKmNum}
          endKm={endKm}
          setEndKm={setEndKm}
          endKmImage={endKmImage}
          calculatedDistance={calculatedDistance}
          canGoNext={canGoNext}
          nextBtnLabel={sc.nextBtn}
          needOdoHint={sc.needOdoHint}
          onTakeOdometerPhoto={onTakeOdometerPhoto}
          onCheckHighDistance={onCheckHighDistance}
          onPreviewPhoto={onPreviewPhoto}
          onScrollToInput={onScrollToInput}
          onNext={handleNextStep}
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
            ordersInputRef={ordersInputRef}
            fuelInputRef={fuelInputRef}
            ordersCardYRef={ordersCardYRef}
            onScrollToInput={onScrollToInput}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            t={t}
          />

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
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

            <View style={[styles.modernInputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: rowDir }]}>
              <TextInput
                ref={fuelInputRef}
                style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                placeholder={t.fuelCostPlaceholder || 'استهلاك البنزين'}
                placeholderTextColor="#94a3b8"
                value={fuelCost}
                onChangeText={setFuelCost}
                keyboardType="numeric"
                returnKeyType="done"
                onFocus={() =>
                  onScrollToInput?.(
                    assignedApps.length > 1
                      ? Math.max(0, ordersCardYRef.current + assignedApps.length * 96)
                      : -1
                  )
                }
              />
              <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.sar || 'ر.س'}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.actionSubmitBtn,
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
                  {t.savingEndBtn || 'جاري إنهاء الدوام وحفظ البيانات...'}
                </Text>
              </View>
            ) : (
              <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                <Ionicons name="stop" size={19} color="#ffffff" />
                <Text style={styles.btnText}>{t.confirmEndBtn || 'إنهاء الدوام وإرسال البيانات'}</Text>
              </View>
            )}
          </TouchableOpacity>

          {!isExemptOdometer ? (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                setStep(1);
                onScrollToInput?.(0);
              }}
              style={[local.backBtn, { flexDirection: rowDir, borderColor: colors.border, backgroundColor: colors.card }]}
            >
              <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={16} color={colors.textSecondary} />
              <Text style={[local.backBtnText, { color: colors.textPrimary }]}>{sc.backBtn}</Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </View>
  );
};

const local = StyleSheet.create({
  stepperRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14 },
  stepPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  stepNumCircle: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#ffffff', fontSize: 11.5, fontWeight: '900' },
  stepLabel: { fontSize: 12, fontWeight: '800' },
  backBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backBtnText: { fontSize: 13, fontWeight: '700' },
});
