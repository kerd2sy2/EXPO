import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet, ViewStyle } from 'react-native';
import { ThemeColors } from '../../types/delegate';
import { CoinovaHeaderBackdrop } from '../common/CoinovaHeaderBackdrop';

interface DashboardSkeletonProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  includeHeader?: boolean;
  topInset?: number;
  hasCustody?: boolean;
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

export const DashboardSkeleton: React.FC<DashboardSkeletonProps> = ({
  colors,
  isDarkMode,
  isRTL,
  includeHeader = false,
  topInset = 0,
  hasCustody = false,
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
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#eef2f7';

  const coralTint = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';
  const greenTint = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7';
  const blueTint = isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe';
  const amberTint = isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7';
  const purpleTint = isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe';

  const headerBone = isDarkMode ? 'rgba(255, 255, 255, 0.14)' : 'rgba(33, 33, 33, 0.12)';
  const headerSubBone = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(33, 33, 33, 0.08)';

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignEdge = isRTL ? 'flex-end' : 'flex-start';

  const kpiRows = [
    [greenTint, blueTint],
    [amberTint, coralTint],
  ];

  const shortcutItems: Array<{
    tint: string;
    isHero: boolean;
    hasBadge?: boolean;
    titleW: string;
    subW: string;
  }> = [
    { tint: coralTint, isHero: true, titleW: '34%', subW: '70%' },
    { tint: coralTint, isHero: false, hasBadge: true, titleW: '38%', subW: '46%' },
    { tint: amberTint, isHero: false, titleW: '30%', subW: '48%' },
    { tint: blueTint, isHero: false, titleW: '36%', subW: '54%' },
    { tint: purpleTint, isHero: false, titleW: '36%', subW: '66%' },
    ...(hasCustody ? [{ tint: coralTint, isHero: false, titleW: '24%', subW: '48%' }] : []),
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
                style={styles.headerIconBone}
                baseColor={headerBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
          </View>
        </>
      ) : null}

      <View style={[styles.container, includeHeader && styles.fullScreenBody, { zIndex: 5 }]}>
        {/* 1. Field Tracking Hero Card Skeleton (Exact 1:1 DashboardHeroCard Dimensions) */}
        <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHeader, { flexDirection: rowDir }]}>
            <View style={[styles.titleGroup, { flexDirection: rowDir }]}>
              <ShimmerBone style={styles.iconBox36} baseColor={coralTint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.titleBone100} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
            <View style={[styles.subtitleGroup, { flexDirection: rowDir }]}>
              <ShimmerBone style={styles.smallTagBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.smallChevronBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
          </View>

          <View style={[styles.innerSurface, { backgroundColor: surfaceBg, borderColor: surfaceBorder, flexDirection: rowDir }]}>
            {[0, 1, 2, 3].map((idx) => (
              <React.Fragment key={idx}>
                <View style={styles.metricQuarter}>
                  <ShimmerBone style={styles.captionBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
                  <ShimmerBone
                    style={styles.statNumBone}
                    baseColor={idx === 1 ? coralTint : idx === 2 ? greenTint : bone}
                    highlightColor={highlight}
                    shimmerAnim={shimmerAnim}
                  />
                </View>
                {idx < 3 && <View style={[styles.vertDivider, { backgroundColor: colors.border }]} />}
              </React.Fragment>
            ))}
          </View>

          <View style={[styles.progressRow, { flexDirection: rowDir }]}>
            <ShimmerBone style={styles.progressTrackBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            <ShimmerBone style={styles.pctBone} baseColor={coralTint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          </View>
        </View>

        {/* 2. Two Rows of Horizontal KPI Cards Skeleton (Exact 1:1 DashboardKpiGrid Dimensions) */}
        {kpiRows.map((rowTints, rowIdx) => (
          <View
            key={rowIdx}
            style={[styles.twoKpiRow, { flexDirection: rowDir, marginBottom: rowIdx === 1 ? 18 : 14 }]}
          >
            {rowTints.map((tint, colIdx) => (
              <View
                key={colIdx}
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
        ))}

        {/* 3. Quick Access Section Header */}
        <View style={[styles.sectionHeader, { alignItems: alignEdge }]}>
          <ShimmerBone style={styles.sectionTitleBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
        </View>

        {/* 4. Exact Quick Access Cards (Shift Hero, Approvals, Oil, Employees, Identifiers, optional Custody) */}
        {shortcutItems.map((item, idx) => (
          <View
            key={idx}
            style={[
              styles.quickCard,
              {
                backgroundColor: item.isHero ? coralTint : colors.card,
                borderColor: item.isHero
                  ? 'rgba(255, 141, 76, 0.35)'
                  : colors.border,
                flexDirection: rowDir,
                marginBottom: idx === shortcutItems.length - 1 ? 0 : 14,
              },
            ]}
          >
            <ShimmerBone
              style={styles.quickIconCircle}
              baseColor={item.isHero ? 'rgba(255, 255, 255, 0.55)' : item.tint}
              highlightColor={highlight}
              shimmerAnim={shimmerAnim}
            />
            <View style={[styles.quickTextCol, { alignItems: alignEdge }]}>
              <ShimmerBone
                style={[styles.quickTitleBone, { width: item.titleW as any }]}
                baseColor={item.isHero ? 'rgba(225, 82, 0, 0.25)' : bone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
              <ShimmerBone
                style={[styles.quickSubBone, { width: item.subW as any }]}
                baseColor={item.isHero ? 'rgba(225, 82, 0, 0.14)' : softBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
            {item.hasBadge && (
              <ShimmerBone style={styles.badgeBone} baseColor={coralTint} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            )}
            <ShimmerBone
              style={styles.chevronBone}
              baseColor={item.isHero ? 'rgba(225, 82, 0, 0.2)' : softBone}
              highlightColor={highlight}
              shimmerAnim={shimmerAnim}
            />
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullScreenWrap: { flex: 1, zIndex: 25 },
  fullScreenBody: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 16 },
  headerRow: {
    height: 72,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerUserGroup: { alignItems: 'center', gap: 12 },
  headerActionsGroup: { alignItems: 'center', gap: 14 },
  avatarBone: { width: 54, height: 54, borderRadius: 27 },
  headerNameBone: { width: 124, height: 15, borderRadius: 7 },
  headerSubBone: { width: 86, height: 11, borderRadius: 5 },
  headerIconBone: { width: 26, height: 26, borderRadius: 10 },
  container: { width: '100%' },
  boneWrap: { overflow: 'hidden' },
  shimmerBeam: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 68,
    opacity: 0.75,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 18,
  },
  cardHeader: { justifyContent: 'space-between', alignItems: 'center' },
  titleGroup: { alignItems: 'center', gap: 10 },
  subtitleGroup: { alignItems: 'center', gap: 4 },
  iconBox36: { width: 36, height: 36, borderRadius: 11 },
  titleBone100: { width: 96, height: 15, borderRadius: 7 },
  smallTagBone: { width: 58, height: 12, borderRadius: 6 },
  smallChevronBone: { width: 14, height: 14, borderRadius: 7 },
  innerSurface: {
    marginTop: 14,
    minHeight: 70,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  metricQuarter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  captionBone: { width: 42, height: 13, borderRadius: 5 },
  statNumBone: { width: 32, height: 24, borderRadius: 6 },
  vertDivider: { width: 1, height: 32 },
  progressRow: { marginTop: 14, height: 20, alignItems: 'center', gap: 10 },
  progressTrackBone: { flex: 1, height: 8, borderRadius: 4 },
  pctBone: { width: 36, height: 16, borderRadius: 6 },
  twoKpiRow: { gap: 14, alignItems: 'stretch' },
  kpiCard: {
    flex: 1,
    flexBasis: 0,
    height: 74,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 10,
  },
  iconBox40: { width: 40, height: 40, borderRadius: 12 },
  kpiCenterCol: { flex: 1, alignItems: 'center', gap: 6 },
  kpiLabelBone: { width: 62, height: 12, borderRadius: 5 },
  kpiValBone: { width: 48, height: 19, borderRadius: 6 },
  sectionHeader: { marginTop: 6, marginBottom: 14, height: 22, justifyContent: 'center' },
  sectionTitleBone: { width: 88, height: 14, borderRadius: 6 },
  quickCard: {
    height: 76,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 12,
  },
  quickIconCircle: { width: 42, height: 42, borderRadius: 14 },
  quickTextCol: { flex: 1, justifyContent: 'center', gap: 7 },
  quickTitleBone: { height: 15, borderRadius: 7 },
  quickSubBone: { height: 12, borderRadius: 5 },
  badgeBone: { width: 28, height: 22, borderRadius: 11 },
  chevronBone: { width: 12, height: 18, borderRadius: 6 },
});
