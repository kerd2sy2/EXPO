import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { SaudiMotorcyclePlate } from '../../../../components/ui/SaudiMotorcyclePlate';
import { homeOilStatusStyles as styles } from './homeOilStatusStyles';
import { OilStatusSnapshot } from './oilStatusCache';
import { OIL_LABELS } from './oilStatusLabels';

type OilLabelsType = (typeof OIL_LABELS)['ar'];

export interface OilStatusMeterBodyProps {
  hasBike: boolean;
  loading: boolean;
  snapshot: OilStatusSnapshot | null;
  labels: OilLabelsType;
  isBroken: boolean;
  isUrgent: boolean;
  mainMessage: string;
  drivenValue: string;
  remainingValue: string;
  elapsedAmount: number;
  segmentStep: number;
  segmentMilestones: string[];
  accentColor: string;
  trackBg: string;
  surfaceBg: string;
  surfaceBorder: string;
  plateDigits: string;
  plateLetters: string;
  hasPlateVisual: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const OilStatusMeterBody: React.FC<OilStatusMeterBodyProps> = React.memo(({
  hasBike,
  loading,
  snapshot,
  labels,
  isBroken,
  isUrgent,
  mainMessage,
  drivenValue,
  remainingValue,
  elapsedAmount,
  segmentStep,
  segmentMilestones,
  accentColor,
  trackBg,
  surfaceBg,
  surfaceBorder,
  plateDigits,
  plateLetters,
  hasPlateVisual,
  colors,
  isDarkMode,
  isRTL,
}) => {
  if (!hasBike) {
    return (
      <>
        <View
          style={[
            styles.bodySurface,
            styles.emptyBodySurface,
            { backgroundColor: surfaceBg, borderColor: surfaceBorder },
          ]}
        >
          <MaterialCommunityIcons
            name="motorbike-off"
            size={24}
            color={colors.textSecondary}
          />
          <Text style={[styles.emptyTitleText, { color: colors.textPrimary }]} numberOfLines={1}>
            {labels.noBikeAssigned}
          </Text>
          <Text style={[styles.emptySubText, { color: colors.textSecondary }]} numberOfLines={1}>
            {labels.noBikeSub}
          </Text>
        </View>

        <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          {segmentMilestones.map((label, idx) => (
            <View key={idx} style={styles.segmentCol}>
              <View style={[styles.segmentTrack, { backgroundColor: trackBg }]} />
              <Text
                style={[styles.segmentTickText, { color: colors.textSecondary, opacity: 0.55 }]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      </>
    );
  }

  if (loading && !snapshot) {
    return (
      <>
        <View
          style={[
            styles.bodySurface,
            {
              backgroundColor: surfaceBg,
              borderColor: surfaceBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <View style={[styles.statsCol, { alignItems: isRTL ? 'flex-end' : 'flex-start', gap: 6 }]}>
            <View style={[styles.skeletonBarSm, { backgroundColor: trackBg }]} />
            <View style={[styles.skeletonBarLg, { backgroundColor: trackBg }]} />
            <View style={[styles.skeletonBarMd, { backgroundColor: trackBg }]} />
          </View>
          {hasPlateVisual ? (
            <View style={styles.plateHolder} pointerEvents="none">
              <SaudiMotorcyclePlate
                digits={plateDigits}
                letters={plateLetters}
                editable={false}
                isDarkMode={false}
                scale={0.42}
              />
            </View>
          ) : null}
        </View>
        <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          {segmentMilestones.map((label, idx) => (
            <View key={idx} style={styles.segmentCol}>
              <View style={[styles.segmentTrack, { backgroundColor: trackBg }]} />
              <Text
                style={[styles.segmentTickText, { color: colors.textSecondary, opacity: 0.55 }]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      </>
    );
  }

  if (snapshot) {
    return (
      <>
        {/* Inner Body: Clean Oil Stats + Readable Saudi Plate */}
        <View
          style={[
            styles.bodySurface,
            {
              backgroundColor: surfaceBg,
              borderColor: surfaceBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <View style={[styles.statsCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.statCaption, { color: colors.textSecondary }]} numberOfLines={1}>
              {labels.remainingLabel}
            </Text>
            <Text style={[styles.remainingBigValue, { color: accentColor }]} numberOfLines={1}>
              {remainingValue}
            </Text>
            <View style={[styles.drivenInlineRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="speedometer-outline" size={13} color={colors.textSecondary} />
              <Text style={[styles.drivenInlineText, { color: colors.textSecondary }]} numberOfLines={1}>
                {isBroken ? labels.passedLabel : labels.drivenLabel}:{' '}
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                  {drivenValue}
                </Text>
              </Text>
            </View>
          </View>

          {hasPlateVisual ? (
            <View style={styles.plateHolder} pointerEvents="none">
              <SaudiMotorcyclePlate
                digits={plateDigits}
                letters={plateLetters}
                editable={false}
                isDarkMode={false}
                scale={0.42}
              />
            </View>
          ) : null}
        </View>

        {/* 5-Segment Oil Progress Bars (1000/5 = 200km bike, 10000/5 = 2000km car) */}
        <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const segStart = idx * segmentStep;
            const fillPct = Math.min(
              100,
              Math.max(0, ((elapsedAmount - segStart) / segmentStep) * 100)
            );
            return (
              <View key={idx} style={styles.segmentCol}>
                <View style={[styles.segmentTrack, { backgroundColor: trackBg }]}>
                  {fillPct > 0 ? (
                    <View
                      style={[
                        styles.segmentFill,
                        {
                          backgroundColor: accentColor,
                          width: `${fillPct}%`,
                          alignSelf: isRTL ? 'flex-end' : 'flex-start',
                        },
                      ]}
                    />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.segmentTickText,
                    { color: fillPct >= 100 ? accentColor : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {segmentMilestones[idx]}
                </Text>
              </View>
            );
          })}
        </View>

        {isUrgent ? (
          <View
            style={[
              styles.urgentBanner,
              {
                backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Ionicons name="alert-circle" size={15} color="#ef4444" />
            <Text
              style={[styles.urgentText, { textAlign: isRTL ? 'right' : 'left' }]}
              numberOfLines={2}
            >
              {mainMessage}
            </Text>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <>
      <View
        style={[
          styles.bodySurface,
          styles.emptyBodySurface,
          { backgroundColor: surfaceBg, borderColor: surfaceBorder },
        ]}
      >
        <Text style={[styles.emptyTitleText, { color: colors.textSecondary }]} numberOfLines={1}>
          {remainingValue}
        </Text>
      </View>
      <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {segmentMilestones.map((label, idx) => (
          <View key={idx} style={styles.segmentCol}>
            <View style={[styles.segmentTrack, { backgroundColor: trackBg }]} />
            <Text
              style={[styles.segmentTickText, { color: colors.textSecondary, opacity: 0.55 }]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
});
