import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { EmployeeProfile, Language, ThemeColors, WorkSession } from '../../../../types/delegate';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { homeOilStatusStyles as styles } from './homeOilStatusStyles';
import { OilChangeHistoryModal } from './OilChangeHistoryModal';
import { DEFAULT_KM_INTERVAL, useHomeOilStatus } from './useHomeOilStatus';
import { OilStatusMeterBody } from './OilStatusMeterBody';

interface HomeOilStatusCardProps {
  employee: EmployeeProfile;
  activeSession: WorkSession | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
}

/**
 * Displays remaining kilometers or remaining days (5-day cycle for broken odometers) until the next oil change.
 */
export const HomeOilStatusCard: React.FC<HomeOilStatusCardProps> = React.memo(({
  employee,
  activeSession,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
}) => {
  const [historyVisible, setHistoryVisible] = useState(false);

  const {
    bike,
    snapshot,
    loading,
    hasBike,
    labels,
    isBroken,
    mainMessage,
    subMetric,
    isUrgent,
    isRedZone,
    drivenValue,
    remainingValue,
    elapsedAmount,
    segmentStep,
    segmentMilestones,
    accentColor,
    accentBg,
    trackBg,
    surfaceBg,
    surfaceBorder,
    plateDigits,
    plateLetters,
    hasPlateVisual,
  } = useHomeOilStatus({ employee, activeSession, colors, isDarkMode, lang });

  return (
    <ModuleErrorBoundary moduleName="كرت متابعة غيار الزيت" colors={colors}>
      <TouchableOpacity
        activeOpacity={0.88}
        disabled={!hasBike}
        onPress={() => setHistoryVisible(true)}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isRedZone ? 'rgba(239, 68, 68, 0.45)' : colors.border,
          },
        ]}
      >
        {/* Header: Icon + Title + Small Cycle Text on Left */}
        <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.iconBox, { backgroundColor: accentBg }]}>
            <MaterialCommunityIcons
              name={isUrgent ? 'oil-temperature' : 'oil'}
              size={20}
              color={isDarkMode ? '#f5f5f5' : '#212121'}
            />
          </View>
          <View style={[styles.titleCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text
              style={[styles.titleText, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
              numberOfLines={1}
            >
              {labels.title}
            </Text>
          </View>
          {hasBike && snapshot && subMetric ? (
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 3 }}>
              <Text style={[styles.cycleCornerText, { color: colors.textSecondary }]} numberOfLines={1}>
                {subMetric}
              </Text>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={14} color={colors.textSecondary} />
            </View>
          ) : (
            <Text style={[styles.cycleCornerText, { color: colors.textSecondary }]} numberOfLines={1}>
              {labels.everyKm(DEFAULT_KM_INTERVAL.toLocaleString('en-US'))}
            </Text>
          )}
        </View>

        <OilStatusMeterBody
          hasBike={hasBike}
          loading={loading}
          snapshot={snapshot}
          labels={labels}
          isBroken={isBroken}
          isUrgent={isUrgent}
          mainMessage={mainMessage}
          drivenValue={drivenValue}
          remainingValue={remainingValue}
          elapsedAmount={elapsedAmount}
          segmentStep={segmentStep}
          segmentMilestones={segmentMilestones}
          accentColor={accentColor}
          trackBg={trackBg}
          surfaceBg={surfaceBg}
          surfaceBorder={surfaceBorder}
          plateDigits={plateDigits}
          plateLetters={plateLetters}
          hasPlateVisual={hasPlateVisual}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      </TouchableOpacity>
      <OilChangeHistoryModal
        visible={historyVisible}
        onClose={() => setHistoryVisible(false)}
        employee={employee}
        bike={bike}
        snapshot={snapshot}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
    </ModuleErrorBoundary>
  );
});
