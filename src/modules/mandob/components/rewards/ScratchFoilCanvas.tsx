import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Animated,
  Easing,
  PanResponder,
  StyleSheet,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const COLS = 18;
const ROWS = 10;
const TOTAL_DOTS = COLS * ROWS;
const REVEAL_THRESHOLD = 0.88;
const PARTICLE_COUNT = 16;

interface ScratchFoilCanvasProps {
  hintText: string;
  revealed: boolean;
  onRevealComplete: () => void;
  children?: React.ReactNode;
}

interface FoilDotMeta {
  idx: number;
  normX: number; // 0..1 center X
  normY: number; // 0..1 center Y
  sizeScale: number;
  tone: string;
}

interface ParticleAnim {
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
  color: string;
  size: number;
}

const FOIL_TONES = ['#242228', '#1e1d22', '#29262d', '#211f25'];
const PARTICLE_COLORS = ['#ff8d4c', '#fbbf24', '#f59e0b', '#fde68a', '#e15200', '#fcd34d'];

// Deterministic pseudo-random for stable organic honeycomb jitter (no squares!)
function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const FOIL_DOTS: FoilDotMeta[] = Array.from({ length: TOTAL_DOTS }, (_, idx) => {
  const r = Math.floor(idx / COLS);
  const c = idx % COLS;
  const rowOffset = r % 2 === 1 ? 0.5 : 0;
  const jitterX = (seededRand(idx * 3 + 1) - 0.5) * 0.24;
  const jitterY = (seededRand(idx * 3 + 2) - 0.5) * 0.24;
  const normX = (c + 0.5 + rowOffset + jitterX) / COLS;
  const normY = (r + 0.5 + jitterY) / ROWS;
  const sizeScale = 0.92 + seededRand(idx * 3 + 3) * 0.24;
  const tone = FOIL_TONES[idx % FOIL_TONES.length];
  return { idx, normX, normY, sizeScale, tone };
});

export const ScratchFoilCanvas: React.FC<ScratchFoilCanvasProps> = ({
  hintText,
  revealed,
  onRevealComplete,
}) => {
  const [size, setSize] = useState({ width: 320, height: 190 });
  const layoutRef = useRef({ width: 320, height: 190 });
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);
  const erasedRef = useRef<Uint8Array>(new Uint8Array(TOTAL_DOTS));
  const erasedCountRef = useRef(0);
  const revealedRef = useRef(revealed);
  const lastHapticRef = useRef(0);
  const lastParticleRef = useRef(0);
  const particleIdxRef = useRef(0);

  const dotAnims = useRef<Animated.Value[]>(
    Array.from({ length: TOTAL_DOTS }, () => new Animated.Value(1))
  ).current;

  const foilGroupOpacity = useRef(new Animated.Value(revealed ? 0 : 1)).current;
  const hintOpacity = useRef(new Animated.Value(1)).current;
  const shimmerX = useRef(new Animated.Value(-1)).current;
  const tiltX = useRef(new Animated.Value(0)).current;
  const tiltY = useRef(new Animated.Value(0)).current;

  const particles = useRef<ParticleAnim[]>(
    Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: new Animated.Value(-50),
      y: new Animated.Value(-50),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0.4),
      color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
      size: 4 + (i % 3) * 2.2,
    }))
  ).current;

  useEffect(() => {
    revealedRef.current = revealed;
    if (revealed) {
      Animated.timing(foilGroupOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      erasedRef.current = new Uint8Array(TOTAL_DOTS);
      erasedCountRef.current = 0;
      lastTouchRef.current = null;
      dotAnims.forEach((v) => v.setValue(1));
      foilGroupOpacity.setValue(1);
      hintOpacity.setValue(1);
      tiltX.setValue(0);
      tiltY.setValue(0);
    }
  }, [revealed, dotAnims, foilGroupOpacity, hintOpacity, tiltX, tiltY]);

  useEffect(() => {
    if (revealed) return;
    shimmerX.setValue(-1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerX, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(850),
        Animated.timing(shimmerX, {
          toValue: -1,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [revealed, shimmerX]);

  const spawnParticle = useCallback(
    (x: number, y: number) => {
      const now = Date.now();
      if (now - lastParticleRef.current < 22) return;
      lastParticleRef.current = now;

      const p = particles[particleIdxRef.current % PARTICLE_COUNT];
      particleIdxRef.current += 1;

      const angle = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * 32;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist + 14;

      p.x.setValue(x);
      p.y.setValue(y);
      p.opacity.setValue(1);
      p.scale.setValue(1);

      Animated.parallel([
        Animated.timing(p.x, {
          toValue: x + dx,
          duration: 340,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(p.y, {
          toValue: y + dy,
          duration: 340,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(p.opacity, {
          toValue: 0,
          duration: 340,
          useNativeDriver: true,
        }),
        Animated.timing(p.scale, {
          toValue: 0.1,
          duration: 340,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [particles]
  );

  const triggerFullReveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Animated.parallel([
      Animated.timing(foilGroupOpacity, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(tiltX, { toValue: 0, useNativeDriver: true }),
      Animated.spring(tiltY, { toValue: 0, useNativeDriver: true }),
    ]).start();
    onRevealComplete();
  }, [foilGroupOpacity, onRevealComplete, tiltX, tiltY]);

  const eraseCircleAt = useCallback(
    (x: number, y: number) => {
      const { width, height } = layoutRef.current;
      if (width <= 0 || height <= 0) return 0;

      // Organic circular brush with slight random edge roughness
      const baseRadius = 24;
      let newlyErased = 0;

      for (let i = 0; i < TOTAL_DOTS; i++) {
        if (erasedRef.current[i] === 1) continue;
        const dot = FOIL_DOTS[i];
        const dx = dot.normX * width - x;
        const dy = dot.normY * height - y;
        const jitterR = baseRadius * (0.82 + seededRand(i + Math.floor(x)) * 0.36);
        if (dx * dx + dy * dy <= jitterR * jitterR) {
          erasedRef.current[i] = 1;
          erasedCountRef.current += 1;
          newlyErased += 1;

          Animated.timing(dotAnims[i], {
            toValue: 0,
            duration: 95,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }).start();
        }
      }
      return newlyErased;
    },
    [dotAnims]
  );

  const scratchStrokeTo = useCallback(
    (x: number, y: number) => {
      if (revealedRef.current) return;
      const { width, height } = layoutRef.current;
      if (width <= 0 || height <= 0) return;

      const nx = Math.max(-1, Math.min(1, (x / width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, (y / height) * 2 - 1));
      tiltY.setValue(nx * 4.5);
      tiltX.setValue(-ny * 4.5);

      let totalNew = 0;
      const prev = lastTouchRef.current;
      if (prev) {
        const dx = x - prev.x;
        const dy = y - prev.y;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.min(12, Math.ceil(dist / 10)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          totalNew += eraseCircleAt(prev.x + dx * t, prev.y + dy * t);
        }
      } else {
        totalNew += eraseCircleAt(x, y);
      }
      lastTouchRef.current = { x, y };

      if (totalNew > 0) {
        if (erasedCountRef.current <= 8) {
          Animated.timing(hintOpacity, {
            toValue: 0,
            duration: 160,
            useNativeDriver: true,
          }).start();
        }

        spawnParticle(x, y);

        const now = Date.now();
        if (now - lastHapticRef.current > 50) {
          lastHapticRef.current = now;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }

        if (erasedCountRef.current / TOTAL_DOTS >= REVEAL_THRESHOLD) {
          triggerFullReveal();
        }
      }
    },
    [eraseCircleAt, hintOpacity, spawnParticle, tiltX, tiltY, triggerFullReveal]
  );

  const handleRelease = useCallback(() => {
    lastTouchRef.current = null;
    Animated.parallel([
      Animated.spring(tiltX, { toValue: 0, friction: 6, useNativeDriver: true }),
      Animated.spring(tiltY, { toValue: 0, friction: 6, useNativeDriver: true }),
    ]).start();
  }, [tiltX, tiltY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !revealedRef.current,
        onMoveShouldSetPanResponder: () => !revealedRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          lastTouchRef.current = null;
          scratchStrokeTo(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
        onPanResponderMove: (evt) => {
          scratchStrokeTo(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
        onPanResponderRelease: handleRelease,
        onPanResponderTerminate: handleRelease,
      }),
    [scratchStrokeTo, handleRelease]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      layoutRef.current = { width, height };
      setSize({ width, height });
    }
  };

  const rotateX = tiltX.interpolate({ inputRange: [-6, 6], outputRange: ['-6deg', '6deg'] });
  const rotateY = tiltY.interpolate({ inputRange: [-6, 6], outputRange: ['-6deg', '6deg'] });
  const shimmerTranslate = shimmerX.interpolate({
    inputRange: [-1, 1],
    outputRange: [-220, 420],
  });

  if (revealed) return null;

  // Large overlapping circles (1.85x cell diameter) so untouched foil is 100% solid & erased edges are completely round/organic
  const baseDotDiameter = Math.max(size.width / COLS, size.height / ROWS) * 1.95;

  return (
    <Animated.View
      style={[
        st.overlayRoot,
        {
          opacity: foilGroupOpacity,
          transform: [{ perspective: 900 }, { rotateX }, { rotateY }],
        },
      ]}
      onLayout={handleLayout}
      {...panResponder.panHandlers}
    >
      {/* Overlapping Organic Circular Foil Droplets (Zero Squares!) */}
      <View style={st.dotsLayer} pointerEvents="none">
        {FOIL_DOTS.map((dot) => {
          const d = baseDotDiameter * dot.sizeScale;
          const left = dot.normX * size.width - d / 2;
          const top = dot.normY * size.height - d / 2;
          const anim = dotAnims[dot.idx];
          return (
            <Animated.View
              key={dot.idx}
              style={{
                position: 'absolute',
                left,
                top,
                width: d,
                height: d,
                borderRadius: d / 2,
                backgroundColor: dot.tone,
                opacity: anim,
                transform: [
                  {
                    scale: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.15, 1],
                    }),
                  },
                ],
              }}
            />
          );
        })}
      </View>

      {/* Diagonal Metallic Shine Sweep */}
      <Animated.View
        pointerEvents="none"
        style={[
          st.shimmerBeam,
          { transform: [{ translateX: shimmerTranslate }, { rotate: '22deg' }] },
        ]}
      />

      {/* Centered Scratch Prompt */}
      <Animated.View pointerEvents="none" style={[st.hintWrap, { opacity: hintOpacity }]}>
        <View style={st.hintPill}>
          <Ionicons name="sparkles" size={16} color="#fbbf24" />
          <Text style={st.hintText}>{hintText}</Text>
        </View>
      </Animated.View>

      {/* Flying Gold / Copper Scratch Dust Particles */}
      {particles.map((p, i) => (
        <Animated.View
          key={`p-${i}`}
          pointerEvents="none"
          style={[
            st.particle,
            {
              width: p.size,
              height: p.size,
              borderRadius: p.size / 2,
              backgroundColor: p.color,
              opacity: p.opacity,
              transform: [{ translateX: p.x }, { translateY: p.y }, { scale: p.scale }],
            },
          ]}
        />
      ))}
    </Animated.View>
  );
};

const st = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    borderRadius: 18,
  },
  dotsLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  shimmerBeam: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 72,
    backgroundColor: 'rgba(255, 226, 173, 0.13)',
  },
  hintWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(17, 17, 20, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    borderRadius: 99,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  hintText: {
    color: '#fef3c7',
    fontSize: 13,
    fontWeight: '800',
  },
  particle: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
