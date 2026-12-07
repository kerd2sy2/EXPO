import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Tracks the active soft-keyboard height.
 *
 * By default (`includeAndroid = false`), returns `0` on Android because native `<Modal>`
 * windows already resize (`adjustResize`) when the soft keyboard opens; adding outer
 * `paddingBottom` on Android `<Modal>` causes a 2x keyboard offset.
 *
 * Pass `includeAndroid = true` for `ScrollView` `contentContainerStyle={{ paddingBottom }}`
 * on full-screen non-modal forms so users can always scroll inputs above the keyboard on
 * Android 15+ edge-to-edge as well as iOS.
 */
export function useKeyboardHeight(active = true, includeAndroid = false): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!active || (!includeAndroid && Platform.OS === 'android')) {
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
