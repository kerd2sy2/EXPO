import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Tracks the active soft-keyboard height reliably on both Android and iOS,
 * including inside native <Modal> overlays where KeyboardAvoidingView is ignored on Android.
 */
export function useKeyboardHeight(active = true): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    // On Android, native <Modal> windows already resize (adjustResize) when the soft keyboard opens.
    // Adding manual paddingBottom on Android causes a 2x keyboard offset that pushes inputs off-screen.
    if (!active || Platform.OS === 'android') {
      setHeight(0);
      return;
    }
    const onShow = (e: any) => {
      const h = Number(e?.endCoordinates?.height || 0);
      if (h > 0) setHeight(h);
    };
    const onHide = () => setHeight(0);

    const subs = [
      Keyboard.addListener('keyboardWillShow', onShow),
      Keyboard.addListener('keyboardWillHide', onHide),
      Keyboard.addListener('keyboardDidShow', onShow),
      Keyboard.addListener('keyboardDidHide', onHide),
    ];

    return () => {
      subs.forEach((s) => s.remove());
    };
  }, [active]);

  return height;
}
