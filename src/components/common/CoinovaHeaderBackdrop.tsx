import React from 'react';
import { Animated, Platform, View, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { HOME_HEADER_HEIGHT } from '../../hooks/app/useCollapsibleHomeHeader';

export const AMBIENT_WASH_HEIGHT = Math.round(Dimensions.get('window').height * 0.38);

interface CoinovaHeaderBackdropProps {
  isDarkMode: boolean;
  variant?: 'header' | 'ambient';
}

export const CoinovaHeaderBackdrop: React.FC<CoinovaHeaderBackdropProps> = ({
  isDarkMode,
  variant = 'header',
}) => {
  if (variant === 'ambient') {
    const ambientGrad = isDarkMode
      ? 'linear-gradient(180deg, rgba(255, 130, 62, 0.16) 0%, rgba(225, 82, 0, 0.07) 36%, rgba(225, 82, 0, 0.02) 70%, rgba(0, 0, 0, 0) 100%)'
      : 'linear-gradient(180deg, rgba(255, 200, 162, 0.95) 0%, rgba(255, 222, 198, 0.72) 34%, rgba(255, 240, 228, 0.36) 68%, rgba(255, 251, 248, 0) 100%)';

    return (
      <View
        pointerEvents="none"
        style={[
          styles.ambient,
          { height: AMBIENT_WASH_HEIGHT, ...({ experimental_backgroundImage: ambientGrad } as any) },
        ]}
      />
    );
  }

  const headerGrad = isDarkMode
    ? 'linear-gradient(180deg, rgba(24, 15, 11, 0.84) 0%, rgba(14, 10, 8, 0.52) 68%, rgba(0, 0, 0, 0) 100%)'
    : 'linear-gradient(180deg, rgba(255, 200, 162, 0.96) 0%, rgba(255, 218, 192, 0.8) 68%, rgba(255, 236, 222, 0) 100%)';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.headerWash,
        { ...({ experimental_backgroundImage: headerGrad } as any) },
      ]}
    />
  );
};

/** Sheer translucent frosted-glass status-bar veil (zero elevation shadow) that fades in on scroll. */
export const CoinovaStatusBarGlass: React.FC<{
  isDarkMode: boolean;
  headerTranslateY: Animated.Value;
}> = ({ isDarkMode, headerTranslateY }) => {
  const insets = useSafeAreaInsets();
  const statusHeight = Math.max(insets.top, Platform.OS === 'android' ? 28 : 0);
  if (statusHeight <= 0) return null;

  const canUseNativeGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();
  const sheerGlassGrad = isDarkMode
    ? 'linear-gradient(180deg, rgba(12, 12, 15, 0.58) 0%, rgba(12, 12, 15, 0.36) 72%, rgba(12, 12, 15, 0) 100%)'
    : 'linear-gradient(180deg, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.38) 72%, rgba(255, 255, 255, 0) 100%)';

  const opacity = headerTranslateY.interpolate({
    inputRange: [-(HOME_HEADER_HEIGHT * 0.7), -12, 0],
    outputRange: [1, 0.2, 0],
    extrapolate: 'clamp',
  });

  if (canUseNativeGlass) {
    return (
      <Animated.View
        pointerEvents="none"
        style={[styles.statusBarGlass, { height: statusHeight, opacity }]}
      >
        <GlassView
          glassEffectStyle="clear"
          colorScheme={isDarkMode ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    );
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.statusBarGlass,
        {
          height: statusHeight + 8,
          opacity,
          ...({ experimental_backgroundImage: sheerGlassGrad } as any),
        },
      ]}
    />
  );
};

/** Ambient top wash that glides upward smoothly in sync with the collapsible header on scroll. */
export const CoinovaAmbientScrollWash: React.FC<{
  isDarkMode: boolean;
  headerTranslateY: Animated.Value;
}> = ({ isDarkMode, headerTranslateY }) => (
  <>
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ambient,
        {
          height: AMBIENT_WASH_HEIGHT,
          transform: [
            {
              translateY: headerTranslateY.interpolate({
                inputRange: [-(HOME_HEADER_HEIGHT + 64), 0],
                outputRange: [-AMBIENT_WASH_HEIGHT, 0],
                extrapolate: 'clamp',
              }),
            },
          ],
        },
      ]}
    >
      <CoinovaHeaderBackdrop isDarkMode={isDarkMode} variant="ambient" />
    </Animated.View>
    <CoinovaStatusBarGlass isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />
  </>
);

const styles = StyleSheet.create({
  ambient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
  },
  statusBarGlass: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 45,
  },
  headerWash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: -16,
  },
});
