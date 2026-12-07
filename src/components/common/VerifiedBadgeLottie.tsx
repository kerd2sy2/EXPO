import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';

const VERIFIED_LOTTIE = require('../../../assets/animations/lottie/Verified.lottie');

// In Verified.lottie (op=63), frames 50..62 fade out to opacity 0.
// Frame 50 is the exact final peak frame where the badge & checkmark are 100% solid and visible.
const FINAL_VISIBLE_FRAME = 50;
const TOTAL_FRAMES = 63;
const FINAL_VISIBLE_PROGRESS = FINAL_VISIBLE_FRAME / TOTAL_FRAMES;
const LAUNCH_DELAY_MS = 2000;
const ANIMATION_DURATION_MS = 1100;

// Module-level session timeline: persists across screen/tab unmounts & remounts
// so navigating away from Mandob Home mid-delay or mid-animation never cancels or resets it.
let hasPlayedInAppSession = false;
let sessionStartedAt: number | null = null;
let sessionCompletionTimer: ReturnType<typeof setTimeout> | null = null;
const sessionListeners = new Set<() => void>();

const markSessionComplete = () => {
  if (sessionCompletionTimer) {
    clearTimeout(sessionCompletionTimer);
    sessionCompletionTimer = null;
  }
  if (!hasPlayedInAppSession) {
    hasPlayedInAppSession = true;
    sessionListeners.forEach((cb) => cb());
  }
};

const ensureSessionTimelineStarted = () => {
  if (hasPlayedInAppSession) return;
  if (sessionStartedAt === null) {
    sessionStartedAt = Date.now();
    sessionCompletionTimer = setTimeout(() => {
      markSessionComplete();
    }, LAUNCH_DELAY_MS + ANIMATION_DURATION_MS);
  }
};

interface VerifiedBadgeLottieProps {
  size?: number;
  /** Render immediately at the completed solid verified frame (e.g. Profile screen). */
  staticBadge?: boolean;
}

export const VerifiedBadgeLottie: React.FC<VerifiedBadgeLottieProps> = ({
  size = 14,
  staticBadge = false,
}) => {
  const lottieRef = useRef<LottieView>(null);
  const [finished, setFinished] = useState<boolean>(staticBadge || hasPlayedInAppSession);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (staticBadge || hasPlayedInAppSession) {
      setFinished(true);
      return;
    }

    ensureSessionTimelineStarted();

    const onDone = () => setFinished(true);
    sessionListeners.add(onDone);

    const elapsed = Date.now() - (sessionStartedAt ?? Date.now());
    const remainingDelay = Math.max(0, LAUNCH_DELAY_MS - elapsed);
    let playTimer: ReturnType<typeof setTimeout> | null = null;

    if (elapsed >= LAUNCH_DELAY_MS + ANIMATION_DURATION_MS) {
      markSessionComplete();
    } else if (remainingDelay > 0) {
      playTimer = setTimeout(() => {
        lottieRef.current?.play(0, FINAL_VISIBLE_FRAME);
      }, remainingDelay);
    } else {
      const animElapsed = elapsed - LAUNCH_DELAY_MS;
      const startFrame = Math.min(
        FINAL_VISIBLE_FRAME - 1,
        Math.max(0, Math.round((animElapsed / ANIMATION_DURATION_MS) * FINAL_VISIBLE_FRAME))
      );
      lottieRef.current?.play(startFrame, FINAL_VISIBLE_FRAME);
    }

    return () => {
      sessionListeners.delete(onDone);
      if (playTimer) clearTimeout(playTimer);
    };
  }, [staticBadge]);

  if (Platform.OS === 'web') {
    return (
      <MaterialIcons
        name="verified"
        size={size}
        color="#1d9bf0"
      />
    );
  }

  // Verified.lottie has ~25% transparent canvas padding on each side for its burst rays.
  // Keeping the layout box equal to the visual badge size (overflow: 'visible') aligns it
  // tightly next to the name while allowing the burst rays to animate freely.
  const canvasSize = Math.round(size * 1.45);
  const boxWidth = Math.round(size * 0.85);

  return (
    <View
      style={{
        width: boxWidth,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'visible',
      }}
      pointerEvents="none"
    >
      <LottieView
        ref={lottieRef}
        source={VERIFIED_LOTTIE}
        autoPlay={false}
        loop={false}
        progress={finished ? FINAL_VISIBLE_PROGRESS : undefined}
        onAnimationFinish={(isCancelled) => {
          if (!isCancelled) {
            markSessionComplete();
            setFinished(true);
          }
        }}
        style={{ width: canvasSize, height: canvasSize }}
      />
    </View>
  );
};
