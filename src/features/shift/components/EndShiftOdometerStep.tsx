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
  const alignTxt = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const softFill = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const orangeTint = isDarkMode ? 'rgba(234, 88, 12, 0.16)' : '#fff7ed';

  const handleOpenCamera = () => {
    Keyboard.dismiss();
    onScrollToInput?.(0);
    onTakeOdometerPhoto('end');
  };

  return (
    <>
      <View style={[local.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {/* Header */}
        <View style={[local.headerRow, { flexDirection: rowDir }]}>
          <View style={[local.iconCircle, { backgroundColor: orangeTint }]}>
            <Ionicons name="speedometer-outline" size={19} color="#ea580c" />
          </View>
          <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
            <Text style={[local.title, { color: colors.textPrimary, textAlign: alignTxt }]}>
              {t.endKmInputLabel || (isRTL ? 'قراءة عداد النهاية' : 'End Odometer')}
            </Text>
            {startKmNum > 0 ? (
              <Text style={[local.sub, { color: colors.textSecondary, textAlign: alignTxt }]}>
                {t.startKmLabel || 'البداية'}: {startKmNum.toLocaleString('en-US')} {t.km || 'كم'}
              </Text>
            ) : null}
          </View>
        </View>

        {/* KM Input */}
        <View
          style={[
            local.inputBox,
            {
              backgroundColor: softFill,
              borderColor: endKm.trim() ? colors.primary + '88' : colors.border,
              flexDirection: rowDir,
            },
          ]}
        >
          <TextInput
            style={[local.input, { color: colors.textPrimary, textAlign: alignTxt }]}
            placeholder={t.endKmPlaceholder || (isRTL ? 'أدخل قراءة العداد' : 'Enter end KM')}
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
          <View style={[local.unitPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[local.unitText, { color: colors.textSecondary }]}>{t.km || 'كم'}</Text>
          </View>
        </View>

        {calculatedDistance > 0 ? (
          <View
            style={[
              local.distRow,
              {
                flexDirection: rowDir,
                backgroundColor:
                  calculatedDistance > 600
                    ? isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2'
                    : orangeTint,
              },
            ]}
          >
            <Ionicons
              name={calculatedDistance > 600 ? 'alert-circle' : 'navigate-outline'}
              size={15}
              color={calculatedDistance > 600 ? '#ef4444' : '#ea580c'}
            />
            <Text
              style={[
                local.distText,
                { color: calculatedDistance > 600 ? '#ef4444' : isDarkMode ? '#fb923c' : '#c2410c' },
              ]}
            >
              {t.calculatedDistLabel || 'المسافة'}: {calculatedDistance} {t.km || 'كم'}
            </Text>
          </View>
        ) : null}

        <View style={[local.divider, { backgroundColor: colors.border }]} />

        {/* Compact Odometer Photo Section */}
        {endKmImage ? (
          <View style={[local.previewBox, { borderColor: colors.border, backgroundColor: softFill }]}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => onPreviewPhoto({ url: endKmImage, title: t.endKmPhotoLabel })}
              style={styles.photoPreviewTouch}
            >
              <Image source={{ uri: endKmImage }} style={styles.photoPreviewImage} resizeMode="cover" />
              <View style={[styles.photoZoomBadge, isRTL ? { left: 8 } : { right: 8 }]}>
                <Ionicons name="expand-outline" size={13} color="#ffffff" />
                <Text style={styles.photoZoomText}>{t.tapToViewPhoto || (isRTL ? 'معاينة' : 'View')}</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.photoRetakeButton,
                isRTL ? { right: 8 } : { left: 8 },
                { backgroundColor: isDarkMode ? 'rgba(18, 18, 22, 0.9)' : 'rgba(255, 255, 255, 0.95)' },
              ]}
              onPress={handleOpenCamera}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-reverse-outline" size={15} color={iconInk} />
              <Text style={[styles.photoRetakeText, { color: iconInk }]}>
                {t.retakePhoto || (isRTL ? 'تغيير' : 'Retake')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              local.cameraStrip,
              {
                flexDirection: rowDir,
                backgroundColor: softFill,
                borderColor: colors.border,
              },
            ]}
            onPress={handleOpenCamera}
            activeOpacity={0.82}
          >
            <View style={[local.cameraIcon, { backgroundColor: orangeTint }]}>
              <Ionicons name="camera-outline" size={21} color="#ea580c" />
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[local.camTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                {t.endKmPhotoLabel || 'تصوير عداد النهاية'}
              </Text>
              <Text style={[local.camSub, { color: colors.textSecondary, textAlign: alignTxt }]} numberOfLines={1}>
                {t.captureCamera || 'اضغط لفتح الكاميرا'}
              </Text>
            </View>
            <Ionicons
              name={isRTL ? 'chevron-back' : 'chevron-forward'}
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        style={[
          local.primaryBtn,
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
          <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={18} color="#ffffff" />
        </View>
      </TouchableOpacity>

      {!canGoNext ? (
        <Text style={[local.hintText, { color: colors.textSecondary }]}>{needOdoHint}</Text>
      ) : null}
    </>
  );
};

const local = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  headerRow: { alignItems: 'center', gap: 10 },
  iconCircle: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  inputBox: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 10,
  },
  input: { flex: 1, fontSize: 17, fontWeight: '800', height: '100%' },
  unitPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  unitText: { fontSize: 11.5, fontWeight: '700' },
  distRow: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, alignItems: 'center', gap: 6 },
  distText: { fontSize: 12, fontWeight: '700' },
  divider: { height: 1, opacity: 0.6 },
  cameraStrip: {
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: 12,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 10,
  },
  cameraIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  camTitle: { fontSize: 13.5, fontWeight: '800' },
  camSub: { fontSize: 11.5, fontWeight: '500', marginTop: 1 },
  previewBox: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', height: 112, position: 'relative' },
  primaryBtn: {
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  hintText: { marginTop: 8, fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
});
