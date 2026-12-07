import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData } from '../../../../../types/delegate';
import { startShiftStyles as styles } from './startShiftStyles';

interface StartShiftOdometerBlockProps {
  isOdometerBroken: boolean;
  startKm: string;
  setStartKm: (val: string) => void;
  autoKmFetched: boolean;
  startKmImage: string | null;
  onTakeOdometerPhoto: (type: 'start' | 'end') => Promise<void>;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
}

export const StartShiftOdometerBlock: React.FC<StartShiftOdometerBlockProps> = ({
  isOdometerBroken,
  startKm,
  setStartKm,
  autoKmFetched,
  startKmImage,
  onTakeOdometerPhoto,
  onPreviewPhoto,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
  if (isOdometerBroken) {
    return null;
  }

  return (
    <>
      {/* Card 2: Odometer Reading */}
      <View style={[styles.stepCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text
          style={[
            styles.cardFieldTitle,
            { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {t.startKmInputLabel || (isRTL ? 'عداد البداية' : 'Start Odometer')}
          <Text style={{ color: '#ef4444' }}> *</Text>
        </Text>

        <View
          style={[
            styles.modernInputBox,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.inputBorder,
            },
          ]}
        >
          <View
            pointerEvents="none"
            style={[styles.inputLeadingIcon, isRTL ? { right: 14 } : { left: 14 }]}
          >
            <Ionicons name="speedometer" size={20} color={isDarkMode ? '#f5f5f5' : '#212121'} />
          </View>
          <TextInput
            style={[styles.modernTextInput, { color: colors.textPrimary }]}
            placeholder={t.startKmPlaceholder || '15400'}
            placeholderTextColor="#94a3b8"
            value={startKm}
            onChangeText={(val) => {
              const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
              setStartKm(val.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`));
            }}
            keyboardType="numeric"
            returnKeyType="done"
          />
          <View
            pointerEvents="none"
            style={[
              styles.unitBadge,
              { backgroundColor: colors.primaryLight },
              isRTL ? { left: 10 } : { right: 10 },
            ]}
          >
            <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.km || 'كم'}</Text>
          </View>
        </View>

        {autoKmFetched && (
          <View
            style={[
              styles.autoFetchedNotice,
              {
                backgroundColor: colors.primaryLight,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Ionicons name="information-circle" size={15} color={colors.textPrimary} />
            <Text
              style={[
                styles.autoFetchedText,
                { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
              ]}
            >
              {t.autoKmFetched ||
                (isRTL
                  ? 'تم جلب عداد نهاية الشفت السابق لهذا الدباب تلقائياً'
                  : 'Auto-fetched last recorded KM')}
            </Text>
          </View>
        )}
      </View>

      {/* Card 3: Odometer Photo Capture */}
      <View style={[styles.stepCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text
          style={[
            styles.cardFieldTitle,
            { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {t.startKmPhotoLabel || (isRTL ? 'صورة العداد' : 'Odometer Photo')}
          <Text style={{ color: '#ef4444' }}> *</Text>
        </Text>

        {startKmImage ? (
          <View
            style={[
              styles.photoPreviewCard,
              { borderColor: colors.border, backgroundColor: colors.inputBg },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => onPreviewPhoto({ url: startKmImage, title: t.startKmPhotoLabel })}
              style={styles.photoPreviewTouch}
            >
              <Image
                source={{ uri: startKmImage }}
                style={styles.photoPreviewImage}
                resizeMode="cover"
              />
              <View style={[styles.photoZoomBadge, isRTL ? { left: 10 } : { right: 10 }]}>
                <Ionicons name="expand-outline" size={14} color="#ffffff" />
                <Text style={styles.photoZoomText}>
                  {t.tapToViewPhoto || (isRTL ? 'معاينة مكبرة' : 'Preview')}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.photoRetakeButton,
                isRTL ? { right: 10 } : { left: 10 },
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(20, 20, 22, 0.92)'
                    : 'rgba(255, 255, 255, 0.96)',
                },
              ]}
              onPress={() => onTakeOdometerPhoto('start')}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-reverse-outline" size={16} color={colors.textPrimary} />
              <Text style={[styles.photoRetakeText, { color: colors.textPrimary }]}>
                {t.retakePhoto || (isRTL ? 'إعادة التصوير' : 'Retake')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.cameraCard,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
            ]}
            onPress={() => onTakeOdometerPhoto('start')}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.cameraIconWrap,
                { backgroundColor: isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9' },
              ]}
            >
              <Ionicons name="camera" size={26} color={isDarkMode ? '#f5f5f5' : '#212121'} />
            </View>
            <Text style={[styles.cameraTitle, { color: colors.textPrimary }]}>
              {t.captureCamera || (isRTL ? 'فتح الكاميرا وتصوير العداد' : 'Open Camera')}
            </Text>
            <Text style={[styles.cameraSubtitle, { color: colors.textSecondary }]}>
              {t.odometerGuideSub ||
                (isRTL
                  ? 'وجّه الكاميرا نحو شاشة العداد وتأكد من وضوح الأرقام'
                  : 'Point camera at odometer display')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </>
  );
};
