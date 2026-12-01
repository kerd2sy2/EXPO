import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { ThemeColors } from '../../../types/delegate';
import { SkeletonItem } from '../../../components/skeletons/SkeletonItem';
import { supervisorSessionEditStyles as styles } from './supervisorSessionEditStyles';

interface SupervisorSessionEditSkeletonProps {
  rowCount?: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const SupervisorSessionEditSkeleton: React.FC<SupervisorSessionEditSkeletonProps> = ({
  rowCount = 2,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const rows = Array.from({ length: Math.max(1, rowCount) });
  const rowBg = isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8fafc';

  return (
    <View style={[styles.page, { backgroundColor: 'transparent' }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Apps & Orders Card Skeleton */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHead, { flexDirection: rowDir }]}>
            <View style={[styles.cardHeadLeft, { flexDirection: rowDir }]}>
              <SkeletonItem width={32} height={32} borderRadius={10} isDarkMode={isDarkMode} />
              <View style={{ gap: 6, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <SkeletonItem width={112} height={14} borderRadius={6} isDarkMode={isDarkMode} />
                <SkeletonItem width={84} height={10} borderRadius={5} isDarkMode={isDarkMode} />
              </View>
            </View>
            <SkeletonItem width={78} height={24} borderRadius={999} isDarkMode={isDarkMode} />
          </View>

          {rows.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.appEditRow,
                { backgroundColor: rowBg, borderColor: colors.border },
              ]}
            >
              <View style={[styles.appTopLine, { flexDirection: rowDir }]}>
                <View style={[styles.personGroup, { flexDirection: rowDir }]}>
                  <SkeletonItem width={38} height={38} borderRadius={19} isDarkMode={isDarkMode} />
                  <SkeletonItem width={120} height={14} borderRadius={6} isDarkMode={isDarkMode} />
                </View>
                <SkeletonItem width={62} height={28} borderRadius={10} isDarkMode={isDarkMode} />
              </View>

              <View
                style={[
                  styles.ordersInputRow,
                  { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <SkeletonItem width={74} height={12} borderRadius={5} isDarkMode={isDarkMode} />
                <SkeletonItem width={96} height={34} borderRadius={9} isDarkMode={isDarkMode} />
              </View>
            </View>
          ))}
        </View>

        {/* 2. Odometer & Time Card Skeleton */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHeadLeft, { flexDirection: rowDir }]}>
            <SkeletonItem width={32} height={32} borderRadius={10} isDarkMode={isDarkMode} />
            <SkeletonItem width={96} height={14} borderRadius={6} isDarkMode={isDarkMode} />
          </View>

          {[0, 1].map((lineIdx) => (
            <React.Fragment key={lineIdx}>
              {lineIdx === 1 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
              <View style={[styles.tripleRow, { flexDirection: rowDir }]}>
                {[1.2, 0.9, 1].map((flex, colIdx) => (
                  <View key={colIdx} style={{ flex, gap: 6, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                    <SkeletonItem width={52} height={10} borderRadius={4} isDarkMode={isDarkMode} />
                    <SkeletonItem width="100%" height={44} borderRadius={12} isDarkMode={isDarkMode} />
                  </View>
                ))}
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* 3. Fuel Card Skeleton */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.fuelRow, { flexDirection: rowDir }]}>
            <View style={[styles.cardHeadLeft, { flexDirection: rowDir }]}>
              <SkeletonItem width={32} height={32} borderRadius={10} isDarkMode={isDarkMode} />
              <SkeletonItem width={90} height={14} borderRadius={6} isDarkMode={isDarkMode} />
            </View>
            <SkeletonItem width={126} height={44} borderRadius={12} isDarkMode={isDarkMode} />
          </View>
        </View>

        {/* 4. Save Button Skeleton */}
        <View style={local.btnWrap}>
          <SkeletonItem width="100%" height={54} borderRadius={16} isDarkMode={isDarkMode} />
        </View>
      </ScrollView>
    </View>
  );
};

const local = StyleSheet.create({
  btnWrap: { marginTop: 4 },
});
