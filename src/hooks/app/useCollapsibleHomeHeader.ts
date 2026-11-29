import React, { useRef, useEffect, useCallback } from 'react';
import {
  Animated,
  DeviceEventEmitter,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { TabType } from '../../types/delegate';

export const HOME_HEADER_HEIGHT = 72;
const HEADER_COLLAPSE_DISTANCE = HOME_HEADER_HEIGHT + 64;

export function resetCollapsibleHeader() {
  DeviceEventEmitter.emit('AAMS_RESET_COLLAPSIBLE_HEADER');
}

export function useCollapsibleHomeHeader(
  currentTab: TabType,
  savedHomeScrollYRef?: React.MutableRefObject<number>
) {
  const headerTranslateY = useRef(new Animated.Value(0)).current;
  const currentTranslateRef = useRef(0);
  const lastScrollY = useRef(0);

  const showHeaderImmediately = useCallback(() => {
    currentTranslateRef.current = 0;
    headerTranslateY.setValue(0);
    lastScrollY.current = 0;
  }, [headerTranslateY]);

  // Always show header whenever switching tabs (including returning to home)
  useEffect(() => {
    showHeaderImmediately();
    if (currentTab === 'home' && savedHomeScrollYRef) {
      savedHomeScrollYRef.current = 0;
    }
  }, [currentTab, showHeaderImmediately, savedHomeScrollYRef]);

  // Also reset header whenever switching internal sub-pages within the same tab
  useEffect(() => {
    const subs = [
      DeviceEventEmitter.addListener('AAMS_RESET_COLLAPSIBLE_HEADER', showHeaderImmediately),
      DeviceEventEmitter.addListener('AAMS_IDENTIFIERS_SUBPAGE', showHeaderImmediately),
      DeviceEventEmitter.addListener('AAMS_CLOSE_IDENTIFIERS_SUBPAGE', showHeaderImmediately),
      DeviceEventEmitter.addListener('AAMS_EDIT_EMPLOYEE_HEADER', showHeaderImmediately),
      DeviceEventEmitter.addListener('AAMS_CLOSE_EDIT_EMPLOYEE', showHeaderImmediately),
    ];
    return () => {
      subs.forEach((s) => s.remove());
    };
  }, [showHeaderImmediately]);

  // Progressive scroll-driven tracking: follows finger smoothly pixel-by-pixel (no sudden jump)
  const handleHomeScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const currentY = Math.max(0, contentOffset.y);

      const canScroll =
        !contentSize?.height ||
        !layoutMeasurement?.height ||
        contentSize.height > layoutMeasurement.height + 24;

      if (!canScroll || currentY <= 4) {
        lastScrollY.current = currentY;
        if (currentTranslateRef.current !== 0) {
          currentTranslateRef.current = 0;
          headerTranslateY.setValue(0);
        }
        return;
      }

      const diff = currentY - lastScrollY.current;
      lastScrollY.current = currentY;

      if (Math.abs(diff) < 0.5) return;

      const nextTranslate = Math.max(
        -HEADER_COLLAPSE_DISTANCE,
        Math.min(0, currentTranslateRef.current - diff)
      );

      if (nextTranslate !== currentTranslateRef.current) {
        currentTranslateRef.current = nextTranslate;
        headerTranslateY.setValue(nextTranslate);
      }
    },
    [headerTranslateY]
  );

  const headerContentOpacity = useRef(
    headerTranslateY.interpolate({
      inputRange: [-48, 0],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    })
  ).current;

  return {
    headerTranslateY,
    headerContentOpacity,
    handleHomeScroll,
    resetHeader: showHeaderImmediately,
  };
}
