import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  Platform,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData, WorkSession, Language } from '../../../types/delegate';
import { AssignedAppEntry } from '../../../utils/assignedAppsHelper';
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
    odometerTitle: string;
    ordersTitle: string;
    fuelTitle: string;
    stepOf: (cur: number, total: number) => string;
    nextBtn: string;
    backBtn: string;
    needOdoHint: string;
    needOrdersHint: string;
  }
> = {
  ar: {
    odometerTitle: 'العداد والصورة',
    ordersTitle: 'عدد الطلبات',
    fuelTitle: 'تكلفة البنزين',
    stepOf: (cur, total) => `الخطوة ${cur} من ${total}`,
    nextBtn: 'التالي',
    backBtn: 'السابق',
    needOdoHint: 'أدخل قراءة عداد النهاية والتقط الصورة للمتابعة',
    needOrdersHint: 'أدخل عدد الطلبات للمتابعة إلى خطوة البنزين',
  },
  en: {
    odometerTitle: 'Odometer & Photo',
    ordersTitle: 'Completed Orders',
    fuelTitle: 'Fuel Cost',
    stepOf: (cur, total) => `Step ${cur} of ${total}`,
    nextBtn: 'Next',
    backBtn: 'Back',
    needOdoHint: 'Enter end odometer reading and capture photo to continue',
    needOrdersHint: 'Enter orders count to continue to fuel',
  },
  ur: {
    odometerTitle: 'میٹر اور تصویر',
    ordersTitle: 'آرڈرز کی تعداد',
    fuelTitle: 'ایندھن کا خرچ',
    stepOf: (cur, total) => `مرحلہ ${cur} از ${total}`,
    nextBtn: 'اگلا',
    backBtn: 'واپس',
    needOdoHint: 'آگے بڑھنے کے لیے میٹر کی ریڈنگ اور تصویر درج کریں',
    needOrdersHint: 'ایندھن کے مرحلے کے لیے آرڈرز درج کریں',
  },
  bn: {
    odometerTitle: 'মিটার ও ছবি',
    ordersTitle: 'অর্ডার সংখ্যা',
    fuelTitle: 'জ্বালানি খরচ',
    stepOf: (cur, total) => `ধাপ ${cur} / ${total}`,
    nextBtn: 'পরবর্তী',
    backBtn: 'পেছনে',
    needOdoHint: 'এগিয়ে যেতে মিটার রিডিং এবং ছবি দিন',
    needOrdersHint: 'জ্বালানি ধাপে যেতে অর্ডার সংখ্যা দিন',
  },
};

type FlowStep = 'odometer' | 'orders' | 'fuel';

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
  const { height: windowHeight } = useWindowDimensions();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const steps: FlowStep[] = isExemptOdometer
    ? ['orders', 'fuel']
    : ['odometer', 'orders', 'fuel'];
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setStepIndex((prev) => Math.min(prev, steps.length - 1));
  }, [steps.length]);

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

  const currentStep: FlowStep = steps[Math.min(stepIndex, steps.length - 1)];

  const sc = STEP_COPY[lang] || STEP_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const amberIconBg = isDarkMode ? 'rgba(234, 179, 8, 0.16)' : '#fef3c7';

  const canLeaveOdometer = endKm.trim().length > 0 && Boolean(endKmImage);
  const canLeaveOrders =
    assignedApps.length > 1
      ? assignedApps.some((a) => (appOrders[a.app_type] || '').trim().length > 0)
      : ordersCount.trim().length > 0;

  const stepTitle =
    currentStep === 'odometer'
      ? sc.odometerTitle
      : currentStep === 'orders'
        ? sc.ordersTitle
        : sc.fuelTitle;

  const goNext = () => {
    Keyboard.dismiss();
    if (currentStep === 'odometer') {
      if (!canLeaveOdometer) return;
      onCheckHighDistance?.(endKm);
    } else if (currentStep === 'orders') {
      if (!canLeaveOrders) return;
    }
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
    onScrollToInput?.(0);
  };

  const goBack = () => {
    Keyboard.dismiss();
    setStepIndex((prev) => Math.max(0, prev - 1));
    onScrollToInput?.(0);
  };

  const centeredMinHeight = Math.max(460, windowHeight - 145);

  return (
    <View style={{ minHeight: isKeyboardOpen ? undefined : centeredMinHeight }}>
      {/* Minimal Modern Segmented Progress Header — Pinned at Top */}
      <View style={local.progressWrap}>
        <View style={[local.progressHeader, { flexDirection: rowDir }]}>
          <Text style={[local.progressTitle, { color: colors.textPrimary }]}>{stepTitle}</Text>
          <Text style={[local.progressCount, { color: colors.textSecondary }]}>
            {sc.stepOf(stepIndex + 1, steps.length)}
          </Text>
        </View>
        <View style={[local.segmentsRow, { flexDirection: rowDir }]}>
          {steps.map((s, idx) => {
            const isCompleted = idx < stepIndex;
            const isActive = idx === stepIndex;
            return (
              <View
                key={s}
                style={[
                  local.segment,
                  {
                    backgroundColor: isActive
                      ? colors.primary
                      : isCompleted
                        ? '#16a34a'
                        : isDarkMode
                          ? 'rgba(255,255,255,0.1)'
                          : '#e2e8f0',
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Step Content Area — Centered Vertically When Keyboard Is Closed */}
      <View
        style={{
          flex: isKeyboardOpen ? 0 : 1,
          justifyContent: isKeyboardOpen ? 'flex-start' : 'center',
        }}
      >

      {currentStep === 'odometer' ? (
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
          onNext={goNext}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          t={t}
        />
      ) : null}

      {currentStep === 'orders' ? (
        <>
          <EndShiftOrdersCard
            assignedApps={assignedApps}
            ordersCount={ordersCount}
            setOrdersCount={setOrdersCount}
            appOrders={appOrders}
            setAppOrders={setAppOrders}
            ordersInputRef={ordersInputRef}
            ordersCardYRef={ordersCardYRef}
            onScrollToInput={onScrollToInput}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            lang={lang}
            t={t}
          />

          <View style={[local.navRow, { flexDirection: rowDir }]}>
            {stepIndex > 0 ? (
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={goBack}
                style={[
                  local.backChipBtn,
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
                local.flexActionBtn,
                canLeaveOrders
                  ? AAMS_BUTTON_GRADIENT
                  : { backgroundColor: isDarkMode ? '#27272a' : '#d6d3d1', opacity: 0.65 },
              ]}
              onPress={goNext}
              disabled={!canLeaveOrders}
              activeOpacity={0.86}
            >
              <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                <Text style={styles.btnText}>{sc.nextBtn}</Text>
                <Ionicons
                  name={isRTL ? 'arrow-back' : 'arrow-forward'}
                  size={19}
                  color="#ffffff"
                />
              </View>
            </TouchableOpacity>
          </View>

          {!canLeaveOrders ? (
            <Text style={[local.hintText, { color: colors.textSecondary }]}>{sc.needOrdersHint}</Text>
          ) : null}
        </>
      ) : null}

      {currentStep === 'fuel' ? (
        <>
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
                ref={fuelInputRef}
                style={[
                  styles.modernTextInput,
                  { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                ]}
                placeholder={t.fuelCostPlaceholder || 'استهلاك البنزين'}
                placeholderTextColor="#94a3b8"
                value={fuelCost}
                onChangeText={setFuelCost}
                keyboardType="numeric"
                returnKeyType="done"
                onFocus={() => onScrollToInput?.(-1)}
              />
              <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>
                  {t.sar || 'ر.س'}
                </Text>
              </View>
            </View>
          </View>

          <View style={[local.navRow, { flexDirection: rowDir }]}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={goBack}
              disabled={submitting}
              style={[
                local.backChipBtn,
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

            <TouchableOpacity
              style={[
                styles.actionSubmitBtn,
                local.flexActionBtn,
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
                  <Ionicons name="stop" size={19} color="#ffffff" />
                  <Text style={styles.btnText}>{t.confirmEndBtn || 'إنهاء الدوام'}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : null}
      </View>
    </View>
  );
};

const local = StyleSheet.create({
  progressWrap: {
    marginBottom: 14,
    gap: 8,
  },
  progressHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  progressTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  progressCount: {
    fontSize: 12,
    fontWeight: '700',
  },
  segmentsRow: {
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 5,
    borderRadius: 999,
  },
  navRow: {
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  flexActionBtn: {
    flex: 1,
    marginTop: 0,
  },
  backChipBtn: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  hintText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
