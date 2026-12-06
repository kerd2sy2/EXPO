import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { ThemeColors } from '@shared/theme/index';

interface IdentifiersScreenSkeletonProps {
  mode: 'platforms' | 'list';
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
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
    outputRange: [-180, 280],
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

export const IdentifiersScreenSkeleton: React.FC<IdentifiersScreenSkeletonProps> = React.memo(({
  mode,
  colors,
  isDarkMode,
  isRTL,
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
  const bannerBone = isDarkMode ? '#222227' : '#e9ecef';
  const highlight = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.72)';
  const innerBoxBg = isDarkMode ? 'rgba(255, 255, 255, 0.035)' : '#f8fafc';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignEdge = isRTL ? 'flex-end' : 'flex-start';

  if (mode === 'platforms') {
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.platformsContainer}
      >
        {[0, 1, 2].map((cardIdx) => (
          <View
            key={cardIdx}
            style={[
              styles.platformCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Exact 132px Full-Bleed Banner Skeleton */}
            <ShimmerBone
              style={styles.bannerBone}
              baseColor={bannerBone}
              highlightColor={highlight}
              shimmerAnim={shimmerAnim}
            />

            {/* Exact 4-Column Footer Stats Skeleton */}
            <View style={[styles.footerRow, { flexDirection: rowDir }]}>
              {[0, 1, 2, 3].map((statIdx) => (
                <React.Fragment key={statIdx}>
                  {statIdx > 0 && (
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  )}
                  <View style={styles.statCell}>
                    <ShimmerBone
                      style={styles.statValBone}
                      baseColor={bone}
                      highlightColor={highlight}
                      shimmerAnim={shimmerAnim}
                    />
                    <ShimmerBone
                      style={styles.statLblBone}
                      baseColor={softBone}
                      highlightColor={highlight}
                      shimmerAnim={shimmerAnim}
                    />
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContainer}
    >
      {/* List Header Row (Platform icon + count | Filter pill) */}
      <View style={[styles.listHeaderRow, { flexDirection: rowDir }]}>
        <View style={[styles.listHeaderLeft, { flexDirection: rowDir }]}>
          <ShimmerBone style={styles.miniLogoBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
          <ShimmerBone style={styles.countTextBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
        </View>
        <ShimmerBone style={styles.filterPillBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
      </View>

      {/* Identifier Cards (Exact 1:1 renderCard Dimensions) */}
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={idx}
          style={[
            styles.idCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.idTopRow, { flexDirection: rowDir }]}>
            <ShimmerBone style={styles.avatarBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            <View style={[styles.idTitleCol, { alignItems: alignEdge }]}>
              <ShimmerBone
                style={[styles.idNameBone, { width: idx % 2 === 0 ? '56%' : '46%' }]}
                baseColor={bone}
                highlightColor={highlight}
                shimmerAnim={shimmerAnim}
              />
              <View style={[styles.idMetaRow, { flexDirection: rowDir }]}>
                <ShimmerBone style={styles.codeBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
                <ShimmerBone style={styles.statusPillBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              </View>
            </View>
          </View>

          <View style={[styles.idInnerBox, { backgroundColor: innerBoxBg }]}>
            <View style={[styles.idInnerRow, { flexDirection: rowDir }]}>
              <ShimmerBone style={styles.empNameBone} baseColor={bone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.keyPillBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
            <View style={[styles.idInnerRow, { flexDirection: rowDir }]}>
              <ShimmerBone style={styles.timeBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
              <ShimmerBone style={styles.historyLinkBone} baseColor={softBone} highlightColor={highlight} shimmerAnim={shimmerAnim} />
            </View>
          </View>
        </View>
      ))}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  boneWrap: { overflow: 'hidden' },
  shimmerBeam: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 74,
    opacity: 0.75,
  },
  // â”€â”€ Mode 1: Platform Picker Cards (Exact 1:1 IdentifierPlatformPickerView) â”€â”€
  platformsContainer: {
    flexGrow: 1,
    justifyContent: 'space-evenly',
    paddingHorizontal: 14,
    paddingTop: 84,
    paddingBottom: 16,
    gap: 18,
  },
  platformCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  bannerBone: {
    height: 132,
    width: '100%',
  },
  footerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  divider: {
    width: 1,
    height: 24,
    opacity: 0.7,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  statValBone: {
    width: 26,
    height: 19,
    borderRadius: 6,
  },
  statLblBone: {
    width: 42,
    height: 13,
    borderRadius: 5,
  },
  // â”€â”€ Mode 2: Identifiers List Cards (Exact 1:1 renderCard) â”€â”€
  listContainer: {
    paddingHorizontal: 14,
    paddingTop: 84,
    paddingBottom: 16,
  },
  listHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  listHeaderLeft: {
    alignItems: 'center',
    gap: 7,
  },
  miniLogoBone: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  countTextBone: {
    width: 58,
    height: 15,
    borderRadius: 6,
  },
  filterPillBone: {
    width: 96,
    height: 28,
    borderRadius: 11,
  },
  idCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 12,
    marginBottom: 9,
    gap: 9,
  },
  idTopRow: {
    alignItems: 'center',
    gap: 11,
  },
  avatarBone: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  idTitleCol: {
    flex: 1,
    gap: 6,
  },
  idNameBone: {
    height: 16,
    borderRadius: 6,
  },
  idMetaRow: {
    alignItems: 'center',
    gap: 6,
  },
  codeBone: {
    width: 52,
    height: 13,
    borderRadius: 5,
  },
  statusPillBone: {
    width: 58,
    height: 18,
    borderRadius: 6,
  },
  idInnerBox: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 7,
  },
  idInnerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  empNameBone: {
    width: '50%',
    height: 14,
    borderRadius: 5,
  },
  keyPillBone: {
    width: 42,
    height: 18,
    borderRadius: 6,
  },
  timeBone: {
    width: '44%',
    height: 12,
    borderRadius: 5,
  },
  historyLinkBone: {
    width: 36,
    height: 12,
    borderRadius: 5,
  },
});
