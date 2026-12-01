import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet, ViewStyle } from 'react-native';
import { ThemeColors } from '../../types/delegate';
import { CoinovaHeaderBackdrop } from '../common/CoinovaHeaderBackdrop';

interface HomeScreenSkeletonProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  includeHeader?: boolean;
  topInset?: number;
  isMultiApp?: boolean;
}

interface ShimmerBoneProps {
  style?: ViewStyle | ViewStyle[];
  baseColor: string;
  highlightColor: string;
  shimmerAnim: Animated.Value;
}

const ShimmerBone: React.FC<ShimmerBoneProps> = React.memo(({
  style,
  baseColor,
  highlightColor,
  shimmerAnim,
}) => {
  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, 260],
  });

  return (
    <View style={[styles.boneWrap, { backgroundColor: baseColor }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerBeam,
          {
            backgroundColor: highlightColor,
            transform: [{ translateX }, { skewX: '-18deg' }],
          },
        ]}
      />
    </View>
  );
});

export const HomeScreenSkeleton: React.FC<HomeScreenSkeletonProps> = ({
  colors,
  isDarkMode,
  isRTL,
  includeHeader = false,
  topInset = 0,
  isMultiApp = false,
}) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1250,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [shimmerAnim]);

  const bone = isDarkMode ? '#26262a' : '#e5e7eb';
  const softBone = isDarkMode ? '#1c1c20' : '#f1f3f5';
  const highlight = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.72)';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';

  const coralTint = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';
  const blueTint = isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe';
  const greenTint = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7';
  const purpleTint = isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe';

  const headerBone = isDarkMode ? 'rgba(255, 255, 255, 0.14)' : 'rgba(33, 33, 33, 0.12)';
  const headerSubBone = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(33, 33, 33, 0.08)';

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignEdge = isRTL ? 'flex-end' : 'flex-start';

  const quickTints = [coralTint, purpleTint, greenTint, blueTint];
  const quickWidths: Array<[string, string]> = [
    ['44%', '70%'],
    ['48%', '74%'],
    ['54%', '78%'],
    ['38%', '66%'],
  ];

  return (
    <View style={includeHeader ? [styles.fullScreenWrap, { backgroundColor: colors.bg }] : undefined}>
      {/* Seamless Coinova Ambient Wash + Unified StatusBar/Header Skeleton */}
      {includeHeader ? (
        <>
          <CoinovaHeaderBackdrop isDarkMode={isDarkMode} variant="ambient" />
          <View style={{ position: 'relative', zIndex: 30, paddingTop: topInset, backgroundColor: 'transparent' }}>
            <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
            <View style={[styles.headerRow, { flexDirection: rowDir }]}>
              <View style={[styles.headerUserGroup, { flexDirection: rowDir }]}>
                <ShimmerBone
                  style={styles.avatarBone}
                  baseColor={headerBone}
                  highlightColor={highlight}
                  shimmerAnim={shimmerAnim}
                />
                <View style={{ alignItems: alignEdge, gap: 6 }}>
                  <ShimmerBone
                    style={styles.headerNameBone}
                    baseColor={headerBone}
                    highlightColor={highlight}
                    shimmerAnim={shimmerAnim}
                  />
                  <ShimmerBone
                    style={styles.headerSubBone}
                    baseColor={headerSubBone}
                    highlightColor={highlight}
                    shimmerAnim={shimmerAnim}
                  />
                </View>
              </View>
              <ShimmerBone
                style={styles.bellBone}
                baseColor={headerBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
          </View>
        </>
      ) : null}

      <View style={[styles.tabContainer, { zIndex: 5 }]}>
        {/* 1. Monthly Target Card Skeleton (Exact 1:1 Dimensions) */}
        <View
          style={[
            styles.targetCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              marginBottom: isMultiApp ? 9 : 20,
            },
          ]}
        >
          <View style={[styles.cardHeader, { flexDirection: rowDir }]}>
            <View style={[styles.titleGroup, { flexDirection: rowDir }]}>
              <ShimmerBone style={styles.iconBox36} baseColor={coralTint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.titleBone100} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
            <ShimmerBone style={styles.smallTagBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>

          <View style={[styles.innerSurface, { backgroundColor: surfaceBg, borderColor: surfaceBorder, flexDirection: rowDir }]}>
            <View style={styles.metricHalf}>
              <ShimmerBone style={styles.captionBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.bigNumBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
            <View style={[styles.vertDivider, { backgroundColor: surfaceBorder }]} />
            <View style={styles.metricHalf}>
              <ShimmerBone style={styles.captionBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.bigNumBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
          </View>

          <View style={[styles.targetProgressRow, { flexDirection: rowDir }]}>
            <ShimmerBone style={styles.progressTrackBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            <ShimmerBone style={styles.pctBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>
        </View>

        {isMultiApp ? (
          <View style={{ flexDirection: rowDir, justifyContent: 'center', alignItems: 'center', gap: 6, marginBottom: 20 }}>
            <ShimmerBone style={{ width: 20, height: 6, borderRadius: 999 }} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            <ShimmerBone style={{ width: 6, height: 6, borderRadius: 999 }} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>
        ) : null}

        {/* 2. Two Separate Horizontal KPI Cards Skeleton (Working Days & Salary) */}
        <View style={[styles.twoKpiRow, { flexDirection: rowDir }]}>
          {[blueTint, greenTint].map((tint, idx) => (
            <View
              key={idx}
              style={[
                styles.kpiCard,
                { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir },
              ]}
            >
              <ShimmerBone style={styles.iconBox40} baseColor={tint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <View style={styles.kpiCenterCol}>
                <ShimmerBone style={styles.kpiLabelBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
                <ShimmerBone style={styles.kpiValBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              </View>
            </View>
          ))}
        </View>

        {/* 3. Oil Status Card Skeleton (Exact 1:1 Dimensions with Plate & 5 Segments) */}
        <View style={[styles.oilCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHeader, { flexDirection: rowDir }]}>
            <View style={[styles.titleGroup, { flexDirection: rowDir }]}>
              <ShimmerBone style={styles.iconBox38} baseColor={greenTint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.titleBone112} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
            <ShimmerBone style={styles.cycleTagBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>

          <View style={[styles.oilBodySurface, { backgroundColor: surfaceBg, borderColor: surfaceBorder, flexDirection: rowDir }]}>
            <View style={[styles.oilStatsCol, { alignItems: alignEdge }]}>
              <ShimmerBone style={styles.oilCaptionBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.oilBigBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.oilSubBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
            <View style={[styles.plateSilhouette, { backgroundColor: isDarkMode ? '#222226' : '#e5e7eb' }]}>
              <View style={styles.plateGridRow}>
                <ShimmerBone style={styles.plateCell} baseColor={isDarkMode ? '#303036' : '#f8f9fa'} highlightColor={highlight} shimmerAnim={shimmerAnim} />
                <ShimmerBone style={styles.plateCell} baseColor={isDarkMode ? '#303036' : '#f8f9fa'} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              </View>
              <View style={styles.plateGridRow}>
                <ShimmerBone style={styles.plateCell} baseColor={isDarkMode ? '#303036' : '#f8f9fa'} highlightColor={highlight} shimmerAnim={shimmerAnim} />
                <ShimmerBone style={styles.plateCell} baseColor={isDarkMode ? '#303036' : '#f8f9fa'} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              </View>
            </View>
          </View>

          <View style={[styles.segmentsRow, { flexDirection: rowDir }]}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <View key={idx} style={styles.segmentCol}>
                <ShimmerBone style={styles.segmentTrackBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
                <ShimmerBone style={styles.segmentTickBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              </View>
            ))}
          </View>
        </View>

        {/* 4. Quick Access Section Header */}
        <View style={[styles.sectionHeader, { alignItems: alignEdge }]}>
          <ShimmerBone style={styles.sectionTitleBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
        </View>

        {/* 5. Primary Start Shift Hero Card Skeleton */}
        <View style={[styles.startBtnBoneCard, { backgroundColor: coralTint, flexDirection: rowDir }]}>
          <ShimmerBone style={styles.startBtnIconBone} baseColor="rgba(255, 255, 255, 0.55)" highlightColor={highlight} shimmerAnim={shimmerAnim} />
          <View style={[styles.quickTextCol, { alignItems: alignEdge }]}>
            <ShimmerBone style={styles.startBtnTitleBone} baseColor="rgba(225, 82, 0, 0.25)" highlightColor={highlight} shimmerAnim={shimmerAnim} />
            <ShimmerBone style={styles.startBtnSubBone} baseColor="rgba(225, 82, 0, 0.14)" highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>
          <ShimmerBone style={styles.chevronBone} baseColor="rgba(225, 82, 0, 0.2)" highlightColor={highlight} shimmerAnim={shimmerAnim} />
        </View>

        {/* 6. All 4 Bottom Quick Access Cards Skeleton (History, Advances, Violations, Complaints) */}
        {quickTints.map((tint, idx) => (
          <View
            key={idx}
            style={[
              styles.quickCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                flexDirection: rowDir,
                marginBottom: idx === quickTints.length - 1 ? 0 : 16,
              },
            ]}
          >
            <ShimmerBone style={styles.quickIconCircle} baseColor={tint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            <View style={[styles.quickTextCol, { alignItems: alignEdge }]}>
              <ShimmerBone
                style={[styles.quickTitleBone, { width: quickWidths[idx][0] as any }]}
                baseColor={bone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
              <ShimmerBone
                style={[styles.quickSubBone, { width: quickWidths[idx][1] as any }]}
                baseColor={softBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
            <ShimmerBone style={styles.chevronBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullScreenWrap: { flex: 1, zIndex: 25 },
  boneWrap: { overflow: 'hidden' },
  shimmerBeam: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 68,
    opacity: 0.75,
  },
  headerRow: {
    height: 72,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerUserGroup: { alignItems: 'center', gap: 12 },
  avatarBone: { width: 54, height: 54, borderRadius: 27 },
  headerNameBone: { width: 124, height: 15, borderRadius: 7 },
  headerSubBone: { width: 86, height: 11, borderRadius: 5 },
  bellBone: { width: 26, height: 26, borderRadius: 13 },
  tabContainer: {
    paddingHorizontal: 16,
    paddingTop: 30,
    paddingBottom: 16,
  },
  targetCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  oilCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
  },
  cardHeader: { justifyContent: 'space-between', alignItems: 'center' },
  titleGroup: { alignItems: 'center', gap: 10 },
  iconBox36: { width: 36, height: 36, borderRadius: 11 },
  iconBox38: { width: 38, height: 38, borderRadius: 12 },
  iconBox40: { width: 40, height: 40, borderRadius: 12 },
  titleBone100: { width: 96, height: 14, borderRadius: 7 },
  titleBone112: { width: 112, height: 14, borderRadius: 7 },
  smallTagBone: { width: 54, height: 12, borderRadius: 6 },
  cycleTagBone: { width: 84, height: 11, borderRadius: 5 },
  innerSurface: {
    marginTop: 14,
    minHeight: 70,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  metricHalf: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5 },
  vertDivider: { width: 1, height: 34, marginHorizontal: 8 },
  captionBone: { width: 48, height: 13, borderRadius: 6 },
  bigNumBone: { width: 76, height: 26, borderRadius: 7 },
  targetProgressRow: { marginTop: 14, height: 18, alignItems: 'center', gap: 10 },
  progressTrackBone: { flex: 1, height: 8, borderRadius: 4 },
  pctBone: { width: 36, height: 15, borderRadius: 6 },
  twoKpiRow: { gap: 14, marginBottom: 20 },
  kpiCard: {
    flex: 1,
    height: 74,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 10,
  },
  kpiCenterCol: { flex: 1, alignItems: 'center', gap: 7 },
  kpiLabelBone: { width: 58, height: 11, borderRadius: 5 },
  kpiValBone: { width: 48, height: 19, borderRadius: 6 },
  oilBodySurface: {
    marginTop: 14,
    minHeight: 94,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  oilStatsCol: { flex: 1, justifyContent: 'center', gap: 6 },
  oilCaptionBone: { width: 48, height: 13, borderRadius: 6 },
  oilBigBone: { width: 96, height: 26, borderRadius: 7 },
  oilSubBone: { width: 104, height: 14, borderRadius: 6 },
  plateSilhouette: {
    width: 143,
    height: 66,
    borderRadius: 6,
    padding: 4,
    gap: 3,
    marginVertical: 2,
    justifyContent: 'center',
  },
  plateGridRow: { flex: 1, flexDirection: 'row', gap: 3 },
  plateCell: { flex: 1, borderRadius: 3 },
  segmentsRow: { marginTop: 14, gap: 6 },
  segmentCol: { flex: 1, alignItems: 'center', gap: 4 },
  segmentTrackBone: { width: '100%', height: 8, borderRadius: 4 },
  segmentTickBone: { width: 24, height: 13, borderRadius: 4 },
  sectionHeader: { marginTop: 8, marginBottom: 14 },
  sectionTitleBone: { width: 92, height: 14, borderRadius: 7 },
  startBtnBoneCard: {
    minHeight: 70,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  startBtnIconBone: { width: 42, height: 42, borderRadius: 14 },
  startBtnTitleBone: { width: '42%', height: 14, borderRadius: 7 },
  startBtnSubBone: { width: '68%', height: 11, borderRadius: 5 },
  quickCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 12,
  },
  quickIconCircle: { width: 42, height: 42, borderRadius: 14 },
  quickTextCol: { flex: 1, gap: 7 },
  quickTitleBone: { height: 14, borderRadius: 7 },
  quickSubBone: { height: 11, borderRadius: 5 },
  chevronBone: { width: 16, height: 16, borderRadius: 8 },
});
