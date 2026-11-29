import React from 'react';
import { Animated, View, StyleSheet, Dimensions } from 'react-native';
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

/** Ambient top wash that glides upward smoothly in sync with the collapsible header on scroll. */
export const CoinovaAmbientScrollWash: React.FC<{
  isDarkMode: boolean;
  headerTranslateY: Animated.Value;
}> = ({ isDarkMode, headerTranslateY }) => (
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
);

const styles = StyleSheet.create({
  ambient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
  },
  headerWash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: -16,
  },
});
