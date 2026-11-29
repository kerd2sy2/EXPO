import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#a855f7', '#facc15', '#ef4444'];
const PIECE_COUNT = 22;

interface Piece {
  id: number;
  x: number;
  drift: number;
  w: number;
  h: number;
  radius: number;
  color: string;
  startOffset: number;
  speed: number;
  spin: string;
}

interface TargetConfettiOverlayProps {
  visible: boolean;
  triggerKey: number;
  onFinish?: () => void;
}

export const TargetConfettiOverlay: React.FC<TargetConfettiOverlayProps> = React.memo(({
  visible,
  triggerKey,
  onFinish,
}) => {
  const pieces = useMemo<Piece[]>(() => {
    return Array.from({ length: PIECE_COUNT }, (_, i) => {
      const isDot = i % 4 === 0;
      return {
        id: i,
        x: ((i + 0.5) / PIECE_COUNT) * (SCREEN_W - 24) + 12,
        drift: (i % 2 === 0 ? 1 : -1) * (18 + ((i * 17) % 34)),
        w: isDot ? 9 : 8,
        h: isDot ? 9 : 16,
        radius: isDot ? 5 : 3,
        color: COLORS[i % COLORS.length],
        startOffset: -40 - ((i * 53) % 240),
        speed: 0.9 + ((i % 4) * 0.14),
        spin: `${(i % 2 === 0 ? 1 : -1) * (270 + (i * 45) % 270)}deg`,
      };
    });
  }, []);

  // Single native-driven clock for buttery-smooth 60fps across all pieces
  const master = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    master.setValue(0);

    const anim = Animated.timing(master, {
      toValue: 1,
      duration: 2800,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    anim.start(({ finished }) => {
      if (finished) onFinish?.();
    });

    return () => anim.stop();
  }, [visible, triggerKey, master, onFinish]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      {pieces.map((p) => {
        const translateY = master.interpolate({
          inputRange: [0, 1],
          outputRange: [p.startOffset, p.startOffset + (SCREEN_H + 300) * p.speed],
        });
        const translateX = master.interpolate({
          inputRange: [0, 0.35, 0.7, 1],
          outputRange: [0, p.drift, -p.drift * 0.65, p.drift * 0.5],
        });
        const rotate = master.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', p.spin],
        });
        const opacity = master.interpolate({
          inputRange: [0, 0.06, 0.8, 1],
          outputRange: [0, 1, 0.95, 0],
        });

        return (
          <Animated.View
            key={p.id}
            renderToHardwareTextureAndroid
            style={{
              position: 'absolute',
              top: 0,
              left: p.x,
              width: p.w,
              height: p.h,
              borderRadius: p.radius,
              backgroundColor: p.color,
              opacity,
              transform: [{ translateY }, { translateX }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    overflow: 'hidden',
  },
});
