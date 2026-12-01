import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, Keyboard, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData } from '../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../constants/delegateTheme';
import { endShiftStyles as styles } from './endShiftStyles';

interface EndShiftOdometerStepProps {
  startKmNum: number;
  endKm: string;
  setEndKm: (val: string) => void;
  endKmImage: string | null;
  calculatedDistance: number;
  canGoNext: boolean;
  nextBtnLabel: string;
  needOdoHint: string;
  onTakeOdometerPhoto: (type: 'start' | 'end') => Promise<void>;
  onCheckHighDistance?: (val?: string) => void;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  onScrollToInput?: (yOffset: number) => void;
  onNext: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
}

export const EndShiftOdometerStep: React.FC<EndShiftOdometerStepProps> = ({
  startKmNum,
  endKm,
  setEndKm,
  endKmImage,
  calculatedDistance,
  canGoNext,
  nextBtnLabel,
  needOdoHint,
  onTakeOdometerPhoto,
  onCheckHighDistance,
  onPreviewPhoto,
  onScrollToInput,
  onNext,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const orangeIconBg = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';

  return (
    <>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.cardHeaderRow, { flexDirection: rowDir }]}>
          <View style={[styles.rowAligned, { flexDirection: rowDir }]}>
            <View style={[styles.fieldIconBox, { backgroundColor: orangeIconBg }]}>
              <Ionicons name="speedometer-outline" size={18} color={iconInk} />
            </View>
            <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                {t.endKmInputLabel || (isRTL ? 'عداد النهاية' : 'End Odometer')}{' '}
                <Text style={{ color: '#ef4444', fontWeight: '900' }}>*</Text>
              </Text>
              {startKmNum > 0 ? (
                <Text style={[styles.startRefText, { color: colors.textSecondary, marginTop: 2 }]}>
                  {t.startKmLabel || 'عداد البداية'}: {startKmNum.toLocaleString('en-US')} {t.km || 'كم'}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <View style={[styles.modernInputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: rowDir }]}>
          <TextInput
            style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
            placeholder={t.endKmPlaceholder || (isRTL ? 'اكتب قراءة عداد النهاية...' : 'Enter end KM...')}
            placeholderTextColor="#94a3b8"
            value={endKm}
            onChangeText={(val) => {
              const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
              setEndKm(val.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`));
            }}
            keyboardType="numeric"
            returnKeyType="done"
            onBlur={() => onCheckHighDistance?.(endKm)}
            onSubmitEditing={() => {
              Keyboard.dismiss();
              onCheckHighDistance?.(endKm);
            }}
          />
          <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
            <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.km || 'كم'}</Text>
          </View>
        </View>

        {calculatedDistance > 0 ? (
          <View
            style={[
              styles.distanceBadge,
              {
                backgroundColor:
                  calculatedDistance > 600
                    ? isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2'
                    : 'rgba(249, 115, 22, 0.12)',
                borderColor: calculatedDistance > 600 ? '#ef4444' : '#fb923c',
                flexDirection: rowDir,
              },
            ]}
          >
            <Ionicons
              name={calculatedDistance > 600 ? 'alert-circle' : 'navigate-circle'}
              size={16}
              color={calculatedDistance > 600 ? '#ef4444' : '#ea580c'}
            />
            <Text
              style={[
                styles.distanceBadgeText,
                { color: calculatedDistance > 600 ? '#ef4444' : isDarkMode ? '#fb923c' : '#c2410c' },
              ]}
            >
              {t.calculatedDistLabel || 'المسافة المقطوعة'}: {calculatedDistance} {t.km || 'كم'}
              {calculatedDistance > 600 ? (isRTL ? ' (أكبر من 600 كم)' : ' (> 600 km)') : ''}
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: 14 }}>
          <Text style={[styles.photoSectionLabel, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.endKmPhotoLabel || 'صورة عداد النهاية'}{' '}
            <Text style={{ color: '#ef4444', fontWeight: '900' }}>*</Text>
          </Text>

          {endKmImage ? (
            <View style={[styles.photoPreviewCard, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => onPreviewPhoto({ url: endKmImage, title: t.endKmPhotoLabel })}
                style={styles.photoPreviewTouch}
              >
                <Image source={{ uri: endKmImage }} style={styles.photoPreviewImage} resizeMode="cover" />
                <View style={[styles.photoZoomBadge, isRTL ? { left: 10 } : { right: 10 }]}>
                  <Ionicons name="expand-outline" size={14} color="#ffffff" />
                  <Text style={styles.photoZoomText}>{t.tapToViewPhoto || (isRTL ? 'معاينة مكبرة' : 'Preview')}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.photoRetakeButton,
                  isRTL ? { right: 10 } : { left: 10 },
                  { backgroundColor: isDarkMode ? 'rgba(20, 20, 22, 0.92)' : 'rgba(255, 255, 255, 0.96)' },
                ]}
                onPress={() => {
                  Keyboard.dismiss();
                  onScrollToInput?.(0);
                  onTakeOdometerPhoto('end');
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="camera-reverse-outline" size={16} color={iconInk} />
                <Text style={[styles.photoRetakeText, { color: iconInk }]}>
                  {t.retakePhoto || (isRTL ? 'إعادة التصوير' : 'Retake')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.cameraCard, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              onPress={() => {
                Keyboard.dismiss();
                onScrollToInput?.(0);
                onTakeOdometerPhoto('end');
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.cameraIconWrap, { backgroundColor: orangeIconBg }]}>
                <Ionicons name="camera" size={24} color={iconInk} />
              </View>
              <Text style={[styles.cameraTitle, { color: colors.textPrimary }]}>
                {t.captureCamera || 'فتح الكاميرا وتصوير العداد'}
              </Text>
              <Text style={[styles.cameraSubtitle, { color: colors.textSecondary }]}>
                {t.odometerGuideSub || 'وجّه الكاميرا نحو شاشة العداد وتأكد من وضوح الأرقام'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.actionSubmitBtn,
          canGoNext
            ? AAMS_BUTTON_GRADIENT
            : { backgroundColor: isDarkMode ? '#27272a' : '#d6d3d1', opacity: 0.65 },
        ]}
        onPress={onNext}
        disabled={!canGoNext}
        activeOpacity={0.86}
      >
        <View style={[styles.btnRow, { flexDirection: rowDir }]}>
          <Text style={styles.btnText}>{nextBtnLabel}</Text>
          <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={19} color="#ffffff" />
        </View>
      </TouchableOpacity>

      {!canGoNext ? (
        <Text style={[local.hintText, { color: colors.textSecondary }]}>{needOdoHint}</Text>
      ) : null}
    </>
  );
};

const local = StyleSheet.create({
  hintText: { marginTop: 8, fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
