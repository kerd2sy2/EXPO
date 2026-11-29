import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Tracks the active soft-keyboard height reliably on both Android and iOS,
 * including inside native <Modal> overlays where KeyboardAvoidingView is ignored on Android.
 */
export function useKeyboardHeight(active = true): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!active) {
      setHeight(0);
      return;
    }
    const onShow = (e: any) => {
      const h = Number(e?.endCoordinates?.height || 0);
      if (h > 0) setHeight(h);
    };
    const onHide = () => setHeight(0);

    const subs = [
      Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', onShow),
      Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', onHide),
    ];
    if (Platform.OS === 'ios') {
      subs.push(Keyboard.addListener('keyboardDidShow', onShow));
      subs.push(Keyboard.addListener('keyboardDidHide', onHide));
    }

    return () => {
      subs.forEach((s) => s.remove());
    };
  }, [active]);

  return height;
}
