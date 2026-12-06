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

// Persists for the full app process lifetime (survives screen/tab navigation,
// resets automatically only when the user fully closes and relaunches the app).
let hasPlayedInAppSession = false;

interface VerifiedBadgeLottieProps {
  size?: number;
}

export const VerifiedBadgeLottie: React.FC<VerifiedBadgeLottieProps> = ({ size = 14 }) => {
  const lottieRef = useRef<LottieView>(null);
  const [finished, setFinished] = useState<boolean>(hasPlayedInAppSession);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (hasPlayedInAppSession) {
      setFinished(true);
      return;
    }

    const timer = setTimeout(() => {
      lottieRef.current?.play(0, FINAL_VISIBLE_FRAME);
    }, LAUNCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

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
            hasPlayedInAppSession = true;
            setFinished(true);
          }
        }}
        style={{ width: canvasSize, height: canvasSize }}
      />
    </View>
  );
};
