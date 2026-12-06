import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import LottieView from 'lottie-react-native';
import { EmployeeProfile, ThemeColors, Language } from '../../../../types/delegate';
import { DelegateViolation } from '../../../../services/api';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { violationsStyles as styles } from './violationsStyles';
import { ViolationCard } from './ViolationCard';
import { ViolationDetailScreen } from './ViolationDetailScreen';
import { isPenaltyViolation } from './violationsHelpers';

interface ViolationsScreenProps {
  employee?: EmployeeProfile | null;
  violations: DelegateViolation[];
  loading?: boolean;
  totalAmount: number;
  deductedAmount: number;
  isDetailMode?: boolean;
  onOpenDetail?: (isPenalty: boolean) => void;
  onRefresh?: () => void;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  topOffset?: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang?: Language;
}

export const ViolationsScreen: React.FC<ViolationsScreenProps> = ({
  employee,
  violations,
  loading = false,
  isDetailMode = false,
  onOpenDetail,
  onRefresh,
  onScroll,
  topOffset = 0,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang = 'ar',
}) => {
  const [selectedViolationId, setSelectedViolationId] = useState<string | null>(null);
  const selectedViolation = selectedViolationId
    ? violations.find((v) => v.id === selectedViolationId) || null
    : null;

  if (isDetailMode && selectedViolation) {
    return (
      <ViolationDetailScreen
        item={selectedViolation}
        employee={employee}
        refreshing={Boolean(loading)}
        onRefresh={onRefresh}
        topOffset={topOffset}
        onScroll={onScroll}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        t={t}
        lang={lang}
      />
    );
  }

  const isEmpty = !loading && violations.length === 0;

  return (
    <View style={styles.tabContainer}>
      <ModuleErrorBoundary moduleName="قائمة المخالفات" colors={colors} onReset={onRefresh}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            topOffset > 0 && { paddingTop: topOffset + 16 },
            isEmpty && styles.emptyScrollContent,
          ]}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(loading)}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
                progressViewOffset={topOffset}
              />
            ) : undefined
          }
        >
          {loading && violations.length === 0 ? (
            <View style={styles.loadingContainer}>
              {[1, 2, 3].map((k) => (
                <View
                  key={k}
                  style={[
                    styles.card,
                    { backgroundColor: colors.card, borderColor: colors.border, opacity: 0.65 },
                  ]}
                >
                  <View
                    style={[
                      styles.cardTopRow,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <View
                      style={[styles.skeletonLine, { width: 150, backgroundColor: colors.inputBg }]}
                    />
                    <View style={[styles.skeletonBadge, { backgroundColor: colors.inputBg }]} />
                  </View>
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: 110, backgroundColor: colors.inputBg, marginTop: 6 },
                    ]}
                  />
                  <View style={[styles.skeletonBox, { backgroundColor: colors.inputBg }]} />
                </View>
              ))}
            </View>
          ) : isEmpty ? (
            <View style={styles.emptyStateWrap}>
              <LottieView
                source={require('../../../../../assets/animations/lottie/empty_invoices.lottie')}
                autoPlay
                loop
                style={styles.emptyLottie}
                resizeMode="contain"
              />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {t.noViolations || 'سجلك نظيف! لا توجد أي مخالفات أو جزاءات مسجلة.'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                {t.noViolationsSub || 'ممتاز! التزام تام بالأنظمة وقواعد السلامة المرورية'}
              </Text>
            </View>
          ) : (
            <View style={styles.listContainer}>
              {violations.map((item) => (
                <ModuleErrorBoundary key={item.id} moduleName="بطاقة مخالفة" colors={colors}>
                  <ViolationCard
                    item={item}
                    onPress={(clicked) => {
                      setSelectedViolationId(clicked.id);
                      onOpenDetail?.(isPenaltyViolation(clicked.reason, (clicked as any).record_type));
                    }}
                    colors={colors}
                    isDarkMode={isDarkMode}
                    isRTL={isRTL}
                    t={t}
                    lang={lang}
                  />
                </ModuleErrorBoundary>
              ))}
            </View>
          )}
        </ScrollView>
      </ModuleErrorBoundary>
    </View>
  );
};
