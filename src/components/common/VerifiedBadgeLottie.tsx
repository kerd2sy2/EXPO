import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';

const VERIFIED_LOTTIE = require('../../../assets/animations/lottie/Verified.lottie');

// Persists for the full app process lifetime (survives screen/tab navigation,
// resets automatically only when the user fully closes and relaunches the app).
let hasPlayedInAppSession = false;

interface VerifiedBadgeLottieProps {
  size?: number;
}

export const VerifiedBadgeLottie: React.FC<VerifiedBadgeLottieProps> = ({ size = 22 }) => {
  const lottieRef = useRef<LottieView>(null);
  const [finished, setFinished] = useState<boolean>(hasPlayedInAppSession);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!hasPlayedInAppSession) {
      lottieRef.current?.play();
    }
  }, []);

  if (Platform.OS === 'web') {
    return (
      <MaterialIcons
        name="verified"
        size={Math.max(14, size - 6)}
        color="#1d9bf0"
        style={{ marginHorizontal: 2 }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 1,
      }}
      pointerEvents="none"
    >
      <LottieView
        ref={lottieRef}
        source={VERIFIED_LOTTIE}
        autoPlay={false}
        loop={false}
        progress={finished ? 1 : undefined}
        onAnimationFinish={(isCancelled) => {
          if (!isCancelled) {
            hasPlayedInAppSession = true;
            setFinished(true);
          }
        }}
        style={{ width: size, height: size }}
      />
    </View>
  );
};
