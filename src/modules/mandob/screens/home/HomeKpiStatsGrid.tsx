import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { EmployeeProfile, WorkSession, ThemeColors, Language } from '../../../../types/delegate';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { SaudiMotorcyclePlate } from '../../../../components/ui/SaudiMotorcyclePlate';
import { parseAssignedPlateInfo } from '../../../../features/plate-scanner/services/plateOcrService';
import { homeScreenStyles as styles } from './homeScreenStyles';

interface HomeKpiStatsGridProps {
  employee: EmployeeProfile;
  activeSession: WorkSession | null;
  currentMonthWorkingDays: number;
  expectedSalary: number;
  isTargetAchieved: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
  t: any;
  section?: 'all' | 'bike' | 'kpis';
  onPressWorkingDays?: () => void;
  onPressExpectedSalary?: () => void;
}

export const HomeKpiStatsGrid: React.FC<HomeKpiStatsGridProps> = React.memo(({
  employee,
  activeSession,
  currentMonthWorkingDays,
  expectedSalary,
  isTargetAchieved,
  colors,
  isDarkMode,
  isRTL,
  lang,
  t,
  section = 'all',
  onPressWorkingDays,
  onPressExpectedSalary,
}) => {
  const isDifferentBike = Boolean(
    activeSession &&
      activeSession.motorcycle_number &&
      (!employee.motorcycle_number ||
        activeSession.motorcycle_number.trim().toUpperCase() !==
          employee.motorcycle_number.trim().toUpperCase())
  );
  const rawBike = (
    isDifferentBike
      ? activeSession?.motorcycle_number || ''
      : employee.motorcycle_number || ''
  ).trim();
  const parsedPlate = rawBike ? parseAssignedPlateInfo(rawBike) : null;
  const miniPlateDigits = parsedPlate?.digits || rawBike.replace(/[^0-9]/g, '');
  const miniPlateLetters =
    parsedPlate?.arLetters || parsedPlate?.enLetters || rawBike.replace(/[0-9]/g, '').trim();
  const hasMiniPlate = Boolean(miniPlateDigits || miniPlateLetters);

  const iconAccentColor = isDarkMode ? '#f5f5f5' : '#212121';
  const daysIconBg = isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe';
  const salaryIconBg = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7';
  const salaryValueColor =
    expectedSalary < 0
      ? '#ef4444'
      : isTargetAchieved
        ? '#16a34a'
        : colors.textPrimary;

  const showBike = section === 'all' || section === 'bike';
  const showKpis = section === 'all' || section === 'kpis';

  return (
    <ModuleErrorBoundary moduleName="إحصائيات المندوب" colors={colors}>
      {/* Clean Transparent Bike Animation + Saudi Plate Row */}
      {showBike ? (
        <View style={styles.homePlateOuterWrap}>
          <View
            style={[
              styles.homePlateCard,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View
              style={[
                styles.homeBikeImageWrap,
                { alignItems: isRTL ? 'flex-end' : 'flex-start' },
              ]}
              pointerEvents="none"
            >
              <LottieView
                source={require('../../../../../assets/animations/lottie/courier_bike.lottie')}
                autoPlay
                loop
                style={styles.homeBikeImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.homePlateSideWrap}>
              {hasMiniPlate ? (
                <View pointerEvents="none">
                  <SaudiMotorcyclePlate
                    digits={miniPlateDigits}
                    letters={miniPlateLetters}
                    editable={false}
                    isDarkMode={false}
                    scale={0.51}
                  />
                </View>
              ) : (
                <Text style={[styles.homePlateEmptyText, { color: colors.textSecondary }]}>
                  {lang === 'en' ? 'No bike assigned' : 'لا يوجد دباب مربوط'}
                </Text>
              )}
            </View>
          </View>
        </View>
      ) : null}

      {/* Two Compact Horizontal Separate Cards: Working Days + Expected Salary */}
      {showKpis ? (
        <View style={[styles.twoKpiCardsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={onPressWorkingDays}
            disabled={!onPressWorkingDays}
            style={[
              styles.separateKpiCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <View style={[styles.metricIconCircle, { backgroundColor: daysIconBg }]}>
              <MaterialCommunityIcons name="calendar-check-outline" size={19} color={iconAccentColor} />
            </View>
            <View style={styles.kpiTextCol}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                {t.workingDays || 'أيام العمل'}
              </Text>
              <Text style={[styles.separateKpiValue, { color: colors.textPrimary }]} numberOfLines={1}>
                {currentMonthWorkingDays}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={onPressExpectedSalary}
            disabled={!onPressExpectedSalary}
            style={[
              styles.separateKpiCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <View style={[styles.metricIconCircle, { backgroundColor: salaryIconBg }]}>
              <Ionicons name="wallet-outline" size={19} color={iconAccentColor} />
            </View>
            <View style={styles.kpiTextCol}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                {t.expectedSalary || 'متوقع الراتب'}
              </Text>
              <View style={[styles.salaryAmountRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Text
                  style={[
                    styles.separateKpiValue,
                    { color: salaryValueColor, marginBottom: 0 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {expectedSalary !== 0 ? expectedSalary.toLocaleString('en-US') : '0'}
                </Text>
                <Image
                  source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                  style={[
                    styles.riyalSymbolImg,
                    { tintColor: salaryValueColor },
                  ]}
                  resizeMode="contain"
                />
              </View>
            </View>
          </TouchableOpacity>
        </View>
      ) : null}
    </ModuleErrorBoundary>
  );
});
