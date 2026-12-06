import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View, ViewStyle } from 'react-native';
import { ThemeColors } from '../../../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../../../constants/delegateTheme';
import { CoinovaHeaderBackdrop } from '../../../../../components/common/CoinovaHeaderBackdrop';
import { ahdaHomeSkeletonStyles as styles } from './custodyHomeStyles';

interface SkeletonProps {
  colors: ThemeColors;
  isDarkMode: boolean;
  includeHeader?: boolean;
  topInset?: number;
}

interface ShimmerBoneProps {
  style?: ViewStyle | ViewStyle[];
  baseColor: string;
  highlightColor: string;
  shimmerAnim: Animated.Value;
}

const ShimmerBone: React.FC<ShimmerBoneProps> = React.memo(
  ({ style, baseColor, highlightColor, shimmerAnim }) => {
    const translateX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-160, 240],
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
  }
);

const useSharedShimmer = () => {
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
  return shimmerAnim;
};

const getSkeletonPalette = (isDarkMode: boolean) => ({
  bone: isDarkMode ? '#26262a' : '#e5e7eb',
  softBone: isDarkMode ? '#1c1c20' : '#f1f3f5',
  highlight: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.72)',
  surfaceBg: isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
  surfaceBorder: isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#eef2f7',
  divider: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
  calendarTint: isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7',
  categoryTints: isDarkMode
    ? [
        'rgba(245, 158, 11, 0.18)',
        'rgba(14, 165, 233, 0.18)',
        'rgba(139, 92, 246, 0.18)',
        'rgba(37, 99, 235, 0.18)',
        'rgba(16, 185, 129, 0.18)',
        'rgba(100, 116, 139, 0.2)',
      ]
    : ['#fef3c7', '#e0f2fe', '#ede9fe', '#dbeafe', '#dcfce7', '#f1f5f9'],
});

// ── 1. Net Custody Card Skeleton (1:1 exact match with AhdaNetCustodyCard) ──
export const AhdaNetCustodyCardSkeleton: React.FC<SkeletonProps> = React.memo(
  ({ colors, isDarkMode }) => {
    const shimmerAnim = useSharedShimmer();
    const p = getSkeletonPalette(isDarkMode);

    return (
      <View
        style={[
          styles.netCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {/* Row 1: Calendar Icon + Date (Right) | Net Balance (Left) */}
        <View style={styles.netHeaderRow}>
          <View style={styles.netTitleGroup}>
            <ShimmerBone
              style={styles.netIconBox}
              baseColor={p.calendarTint}
              highlightColor={p.highlight}
              shimmerAnim={shimmerAnim}
            />
            <ShimmerBone
              style={{ width: 122, height: 15, borderRadius: 6 }}
              baseColor={p.bone}
              highlightColor={p.highlight}
              shimmerAnim={shimmerAnim}
            />
          </View>

          <ShimmerBone
            style={{ width: 88, height: 24, borderRadius: 7 }}
            baseColor={p.bone}
            highlightColor={p.highlight}
            shimmerAnim={shimmerAnim}
          />
        </View>

        {/* Row 2: 4-Column Metrics Surface (أمس | المضافة | الإجمالي | المصاريف) */}
        <View
          style={[
            styles.metricsSurface,
            { backgroundColor: p.surfaceBg, borderColor: p.surfaceBorder },
          ]}
        >
          {[0, 1, 2, 3].map((idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && (
                <View style={[styles.metricDivider, { backgroundColor: p.divider }]} />
              )}
              <View style={styles.metricCol}>
                <ShimmerBone
                  style={{ width: 34, height: 12, borderRadius: 4, marginBottom: 6 }}
                  baseColor={p.softBone}
                  highlightColor={p.highlight}
                  shimmerAnim={shimmerAnim}
                />
                <ShimmerBone
                  style={{ width: 46, height: 16, borderRadius: 5 }}
                  baseColor={p.bone}
                  highlightColor={p.highlight}
                  shimmerAnim={shimmerAnim}
                />
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* Row 3: Progress Track + Percentage */}
        <View style={styles.progressRow}>
          <View style={[styles.progressTrack, { backgroundColor: p.softBone }]}>
            <ShimmerBone
              style={{ width: '42%', height: 7, borderRadius: 4 }}
              baseColor={p.bone}
              highlightColor={p.highlight}
              shimmerAnim={shimmerAnim}
            />
          </View>
          <ShimmerBone
            style={{ width: 34, height: 14, borderRadius: 4 }}
            baseColor={p.bone}
            highlightColor={p.highlight}
            shimmerAnim={shimmerAnim}
          />
        </View>

        {/* Row 4: Fixed-Height Footer Action Slot (حذف العهدة المضافة / لا توجد عهدة) */}
        <View style={[styles.footerAction, { borderTopColor: colors.border }]}>
          <ShimmerBone
            style={{ width: 15, height: 15, borderRadius: 4 }}
            baseColor={p.softBone}
            highlightColor={p.highlight}
            shimmerAnim={shimmerAnim}
          />
          <ShimmerBone
            style={{ width: 112, height: 15, borderRadius: 5 }}
            baseColor={p.bone}
            highlightColor={p.highlight}
            shimmerAnim={shimmerAnim}
          />
        </View>
      </View>
    );
  }
);

// ── 2. Category Breakdown Grid Skeleton (1:1 exact match with AhdaCategoryGrid) ──
export const AhdaCategoryGridSkeleton: React.FC<SkeletonProps> = React.memo(
  ({ colors, isDarkMode }) => {
    const shimmerAnim = useSharedShimmer();
    const p = getSkeletonPalette(isDarkMode);

    return (
      <View style={styles.gridContainer}>
        {/* Section Header: Icon + Title (Right) | Hint (Left) */}
        <View style={styles.gridHeaderRow}>
          <View style={styles.gridTitleRow}>
            <ShimmerBone
              style={{ width: 17, height: 17, borderRadius: 5 }}
              baseColor={p.bone}
              highlightColor={p.highlight}
              shimmerAnim={shimmerAnim}
            />
            <ShimmerBone
              style={{ width: 148, height: 15, borderRadius: 5 }}
              baseColor={p.bone}
              highlightColor={p.highlight}
              shimmerAnim={shimmerAnim}
            />
          </View>
          <ShimmerBone
            style={{ width: 78, height: 10, borderRadius: 4 }}
            baseColor={p.softBone}
            highlightColor={p.highlight}
            shimmerAnim={shimmerAnim}
          />
        </View>

        {/* 6 Category Cards in 2 Columns */}
        <View style={styles.categoryGrid}>
          {p.categoryTints.map((tint, idx) => (
            <View
              key={idx}
              style={[
                styles.categoryCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.categoryCardTop}>
                <ShimmerBone
                  style={styles.categoryIconBox}
                  baseColor={tint}
                  highlightColor={p.highlight}
                  shimmerAnim={shimmerAnim}
                />
                <ShimmerBone
                  style={{ width: 58, height: 12, borderRadius: 5 }}
                  baseColor={p.bone}
                  highlightColor={p.highlight}
                  shimmerAnim={shimmerAnim}
                />
              </View>
              <View style={styles.categoryCardBottom}>
                <ShimmerBone
                  style={{ width: 56, height: 16, borderRadius: 5 }}
                  baseColor={p.bone}
                  highlightColor={p.highlight}
                  shimmerAnim={shimmerAnim}
                />
                <ShimmerBone
                  style={{ width: 11, height: 11, borderRadius: 4 }}
                  baseColor={p.softBone}
                  highlightColor={p.highlight}
                  shimmerAnim={shimmerAnim}
                />
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  }
);

// ── 3. Day Expenses Summary Card Skeleton (1:1 exact match with AhdaDayExpensesSummaryCard) ──
export const AhdaDayExpensesSummaryCardSkeleton: React.FC<SkeletonProps> = React.memo(
  ({ isDarkMode }) => {
    const shimmerAnim = useSharedShimmer();
    const highlight = isDarkMode ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.45)';

    return (
      <View style={styles.summaryRowWrap}>
        <View style={[styles.summaryCard, AAMS_BUTTON_GRADIENT]}>
          <View style={styles.summaryRight}>
            <ShimmerBone
              style={styles.summaryIconBox}
              baseColor="rgba(255, 255, 255, 0.22)"
              highlightColor={highlight}
              shimmerAnim={shimmerAnim}
            />
            <View style={{ alignItems: 'flex-end', justifyContent: 'center', minHeight: 39, gap: 6 }}>
              <ShimmerBone
                style={{ width: 88, height: 15, borderRadius: 5 }}
                baseColor="rgba(255, 255, 255, 0.32)"
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
              <ShimmerBone
                style={{ width: 124, height: 12, borderRadius: 4 }}
                baseColor="rgba(255, 255, 255, 0.22)"
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
          </View>
          <ShimmerBone
            style={{ width: 14, height: 14, borderRadius: 5 }}
            baseColor="rgba(255, 255, 255, 0.28)"
            highlightColor={highlight}
            shimmerAnim={shimmerAnim}
          />
        </View>
      </View>
    );
  }
);

// ── Combined Home Skeleton (Supports full-screen boot with 1:1 AhdaHeader + 2 Left Action Icons) ──
export const AhdaHomeSkeleton: React.FC<SkeletonProps> = ({
  colors,
  isDarkMode,
  includeHeader = false,
  topInset = 0,
}) => {
  const shimmerAnim = useSharedShimmer();
  const highlight = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.72)';
  const headerBone = isDarkMode ? 'rgba(255, 255, 255, 0.14)' : 'rgba(33, 33, 33, 0.12)';
  const headerSubBone = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(33, 33, 33, 0.08)';

  if (!includeHeader) {
    return (
      <>
        <AhdaNetCustodyCardSkeleton colors={colors} isDarkMode={isDarkMode} />
        <AhdaCategoryGridSkeleton colors={colors} isDarkMode={isDarkMode} />
        <AhdaDayExpensesSummaryCardSkeleton colors={colors} isDarkMode={isDarkMode} />
      </>
    );
  }

  return (
    <View style={[styles.fullScreenWrap, { backgroundColor: colors.bg }]}>
      <CoinovaHeaderBackdrop isDarkMode={isDarkMode} variant="ambient" />

      {/* 1:1 AhdaHeader Skeleton (Avatar + Name/Branch on Right | 2 Action Icons on Left) */}
      <View style={{ position: 'relative', zIndex: 30, paddingTop: topInset, backgroundColor: 'transparent' }}>
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <View style={styles.headerContainer}>
          <View style={styles.headerRightGroup}>
            <ShimmerBone
              style={styles.headerAvatar}
              baseColor={headerBone}
              highlightColor={highlight}
              shimmerAnim={shimmerAnim}
            />
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <ShimmerBone
                style={{ width: 108, height: 14, borderRadius: 6 }}
                baseColor={headerBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
              <ShimmerBone
                style={{ width: 76, height: 11, borderRadius: 5 }}
                baseColor={headerSubBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
          </View>

          {/* Left: 2 Bare Header Icons (Calendar + Search — matching AhdaHeader 1:1) */}
          <View style={styles.headerActions}>
            <View style={styles.actionSlot}>
              <ShimmerBone
                style={styles.actionIconBone}
                baseColor={headerBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
            <View style={styles.actionSlot}>
              <ShimmerBone
                style={styles.actionIconBone}
                baseColor={headerBone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Body matching AhdaHomeScreen scrollContent 1:1 (paddingHorizontal: 16, paddingTop: 16, gap: 14) */}
      <View style={styles.fullScreenBody}>
        <AhdaNetCustodyCardSkeleton colors={colors} isDarkMode={isDarkMode} />
        <AhdaCategoryGridSkeleton colors={colors} isDarkMode={isDarkMode} />
        <AhdaDayExpensesSummaryCardSkeleton colors={colors} isDarkMode={isDarkMode} />
      </View>
    </View>
  );
};
