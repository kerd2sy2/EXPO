import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData, Language } from '../../../../../types/delegate';
import { formatImageUrl } from '../../../../../services/api';
import { ModuleErrorBoundary } from '../../../../../components/error-boundaries/ModuleErrorBoundary';
import { SaudiMotorcyclePlate } from '../../../../../components/ui/SaudiMotorcyclePlate';
import { parseAssignedPlateInfo } from '../../../../../features/plate-scanner/services/plateOcrService';
import { startShiftStyles as styles } from './startShiftStyles';
import { StartShiftOdometerBlock } from './StartShiftOdometerBlock';
import { AAMS_BUTTON_GRADIENT } from '../../../../../constants/delegateTheme';

interface StartShiftSectionProps {
  enteredMotorcycle: string;
  plateDigits: string;
  plateLetters: string;
  assignedBike: string;
  isBikeMatching: boolean;
  isOdometerBroken: boolean;
  startKm: string;
  setStartKm: (val: string) => void;
  autoKmFetched: boolean;
  startKmImage: string | null;
  canStartShift: boolean;
  submitting: boolean;
  activeBikeRegistrationImage?: string | null;
  needsOilChange?: boolean;
  onOpenOilChangeModal?: () => void;
  onScanPlate?: () => void;
  onTakeOdometerPhoto: (type: 'start' | 'end') => Promise<void>;
  onStartShift: () => Promise<void>;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang?: Language;
}

export const StartShiftSection: React.FC<StartShiftSectionProps> = ({
  enteredMotorcycle,
  plateDigits,
  plateLetters,
  assignedBike,
  isBikeMatching,
  isOdometerBroken,
  startKm,
  setStartKm,
  autoKmFetched,
  startKmImage,
  canStartShift,
  submitting,
  activeBikeRegistrationImage,
  needsOilChange,
  onOpenOilChangeModal,
  onScanPlate,
  onTakeOdometerPhoto,
  onStartShift,
  onPreviewPhoto,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang = 'ar',
}) => {
  return (
    <View style={styles.pageWrap}>
      {/* Card 1: Motorcycle Plate & Choose Another Bike */}
      <View style={[styles.stepCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text
          style={[
            styles.cardFieldTitle,
            { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {lang === 'en'
            ? 'Motorcycle Plate'
            : lang === 'ur'
              ? 'موٹرسائیکل نمبر پلیٹ'
              : lang === 'bn'
                ? 'বাইকের নম্বর প্লেট'
                : 'لوحة الدباب'}
        </Text>

        <ModuleErrorBoundary moduleName="لوحة الدباب" colors={colors}>
          {(() => {
            const rawPlate = (enteredMotorcycle || assignedBike || '').trim();
            const parsed = rawPlate ? parseAssignedPlateInfo(rawPlate) : null;
            const displayDigits =
              plateDigits || parsed?.digits || rawPlate.replace(/[^0-9]/g, '');
            const displayLetters =
              plateLetters ||
              parsed?.arLetters ||
              parsed?.enLetters ||
              rawPlate.replace(/[0-9]/g, '').trim();
            const chooseOtherBikeLabel =
              lang === 'en'
                ? 'Choose Another Bike'
                : lang === 'ur'
                  ? 'دوسری بائیک منتخب کریں'
                  : lang === 'bn'
                    ? 'অন্য বাইক নির্বাচন করুন'
                    : 'اختيار دباب آخر';

            return (
              <View style={styles.plateDisplaySection}>
                {Boolean(displayDigits || displayLetters) ? (
                  <View style={styles.plateVisualWrap}>
                    <SaudiMotorcyclePlate
                      digits={displayDigits}
                      letters={displayLetters}
                      editable={false}
                      isDarkMode={isDarkMode}
                      scale={0.78}
                    />
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.chooseOtherBikeBtn,
                    {
                      backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9',
                      borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.14)' : '#e2e8f0',
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                  onPress={onScanPlate}
                  activeOpacity={0.78}
                >
                  <Ionicons name="swap-horizontal-outline" size={17} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                  <Text style={[styles.chooseOtherBikeBtnText, { color: colors.textPrimary }]}>
                    {chooseOtherBikeLabel}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })()}
        </ModuleErrorBoundary>

        {/* Motorcycle Oil Change Warning Banner */}
        {Boolean(enteredMotorcycle && needsOilChange) && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onOpenOilChangeModal}
            style={[
              styles.oilChangeWarningBadge,
              {
                backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
                borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.4)' : '#fca5a5',
                flexDirection: isRTL ? 'row-reverse' : 'row',
                marginTop: 10,
              },
            ]}
          >
            <Ionicons name="alert-circle" size={22} color="#ef4444" />
            <View style={{ flex: 1, marginHorizontal: 8 }}>
              <Text
                style={{
                  color: isDarkMode ? '#fca5a5' : '#b91c1c',
                  fontSize: 12.5,
                  fontWeight: '800',
                  textAlign: isRTL ? 'right' : 'left',
                }}
              >
                {t.oilChangeAlertTitle || (isRTL ? 'تغيير زيت الدباب مطلوب' : 'Oil Change Required')}
              </Text>
              <Text
                style={{
                  color: isDarkMode ? '#f87171' : '#dc2626',
                  fontSize: 11,
                  marginTop: 2,
                  fontWeight: '600',
                  textAlign: isRTL ? 'right' : 'left',
                }}
              >
                {t.oilChangeAlertMessage ||
                  (isRTL
                    ? 'ارجع الى المشرف لتغير زيت الدباب اولا'
                    : 'Please return to supervisor to change the motorcycle oil first')}
              </Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>

      {/* Card 2 & Card 3: Odometer Reading Card + Odometer Photo Card */}
      <ModuleErrorBoundary moduleName="قراءة وصورة عداد البداية" colors={colors}>
        <StartShiftOdometerBlock
          isOdometerBroken={isOdometerBroken}
          startKm={startKm}
          setStartKm={setStartKm}
          autoKmFetched={autoKmFetched}
          startKmImage={startKmImage}
          onTakeOdometerPhoto={onTakeOdometerPhoto}
          onPreviewPhoto={onPreviewPhoto}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          t={t}
        />
      </ModuleErrorBoundary>

      {/* Standalone Confirm Start Shift Action Button (Outside Cards) */}
      <TouchableOpacity
        style={[
          styles.actionSubmitBtn,
          canStartShift
            ? AAMS_BUTTON_GRADIENT
            : { backgroundColor: isDarkMode ? '#27272a' : '#d6ccc5' },
          { opacity: canStartShift && !submitting ? 1 : 0.65 },
        ]}
        onPress={onStartShift}
        disabled={!canStartShift || submitting}
        activeOpacity={0.85}
      >
          {submitting ? (
            <View style={[styles.btnRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <ActivityIndicator color="#ffffff" size="small" />
              <Text style={[styles.btnText, { marginHorizontal: 8 }]}>
                {t.savingStartBtn ||
                  (isRTL ? 'جاري بدء الدوام وحفظ البيانات...' : 'Starting shift...')}
              </Text>
            </View>
          ) : (
            <View style={[styles.btnRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="play" size={20} color="#ffffff" />
              <Text style={styles.btnText}>
                {t.confirmStartBtn || (isRTL ? 'تأكيد وبدء الدوام الآن' : 'Start Shift')}
              </Text>
            </View>
          )}
        </TouchableOpacity>
    </View>
  );
};
