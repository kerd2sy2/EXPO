import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  PanResponder,
  StyleSheet,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Language, ThemeColors } from '../../../../types/delegate';
import { ScratchRewardItem } from '../../../../services/api/rewardsApi';
import { getRewardCopy } from './rewardCopy';

const COLS = 9;
const ROWS = 5;
const TOTAL_TILES = COLS * ROWS;
const REVEAL_THRESHOLD = 0.42;

interface ScratchRewardSheetProps {
  visible: boolean;
  reward: ScratchRewardItem | null;
  employeeName: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  onScratched: (reward: ScratchRewardItem) => void;
  onClose: () => void;
}

export const ScratchRewardSheet: React.FC<ScratchRewardSheetProps> = ({
  visible,
  reward,
  employeeName,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  onScratched,
  onClose,
}) => {
  const copy = getRewardCopy(lang);
  const [scratchedTiles, setScratchedTiles] = useState<Set<number>>(() => new Set());
  const [revealed, setRevealed] = useState(false);
  const cardLayoutRef = useRef({ width: 300, height: 170 });
  const lastHapticRef = useRef(0);
  const revealedRef = useRef(false);

  useEffect(() => {
    if (!reward) return;
    const isAlreadyScratched = reward.status === 'SCRATCHED';
    setRevealed(isAlreadyScratched);
    revealedRef.current = isAlreadyScratched;
    setScratchedTiles(new Set());
  }, [reward?.id, reward?.status, visible]);

  const triggerReveal = useCallback(() => {
    if (revealedRef.current || !reward) return;
    revealedRef.current = true;
    setRevealed(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onScratched(reward);
  }, [reward, onScratched]);

  const eraseAtPoint = useCallback(
    (x: number, y: number) => {
      if (revealedRef.current) return;
      const { width, height } = cardLayoutRef.current;
      if (width <= 0 || height <= 0) return;

      const col = Math.floor((x / width) * COLS);
      const row = Math.floor((y / height) * ROWS);
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;

      setScratchedTiles((prev) => {
        const next = new Set(prev);
        let added = false;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const r = row + dr;
            const c = col + dc;
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
              const idx = r * COLS + c;
              if (!next.has(idx)) {
                next.add(idx);
                added = true;
              }
            }
          }
        }
        if (!added) return prev;

        const now = Date.now();
        if (now - lastHapticRef.current > 65) {
          lastHapticRef.current = now;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }

        if (next.size / TOTAL_TILES >= REVEAL_THRESHOLD) {
          setTimeout(triggerReveal, 60);
        }
        return next;
      });
    },
    [triggerReveal]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !revealedRef.current,
        onMoveShouldSetPanResponder: () => !revealedRef.current,
        onPanResponderGrant: (evt) => {
          eraseAtPoint(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
        onPanResponderMove: (evt) => {
          eraseAtPoint(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
      }),
    [eraseAtPoint]
  );

  const handleCardLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      cardLayoutRef.current = { width, height };
    }
  };

  if (!reward) return null;

  const shortCode = reward.id.slice(0, 8).toUpperCase();
  const formattedAmount = Number(reward.amount || 0).toLocaleString('en-US');
  const pct = Math.min(100, Math.round((scratchedTiles.size / (TOTAL_TILES * REVEAL_THRESHOLD)) * 100));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            s.sheet,
            {
              backgroundColor: isDarkMode ? '#141416' : '#ffffff',
              borderColor: isDarkMode ? '#26262a' : '#e5e7eb',
            },
          ]}
        >
          {/* Drag Handle */}
          <View style={[s.handle, { backgroundColor: isDarkMode ? '#3f3f46' : '#d4d4d8' }]} />

          {/* Header */}
          <View style={s.headerWrap}>
            <View
              style={[
                s.iconCircle,
                { backgroundColor: isDarkMode ? 'rgba(255,141,76,0.18)' : '#ffe8d9' },
              ]}
            >
              <Ionicons
                name={revealed ? 'gift' : 'sparkles'}
                size={24}
                color={isDarkMode ? '#f5f5f5' : '#212121'}
              />
            </View>
            <Text style={[s.title, { color: colors.textPrimary }]}>
              {revealed ? copy.sheetTitleRevealed : copy.sheetTitlePending}
            </Text>
            {!!reward.note && (
              <Text style={[s.subtitle, { color: colors.textSecondary }]}>{reward.note}</Text>
            )}
          </View>

          {/* Interactive Scratch Card Container */}
          <View
            style={[
              s.cardOuter,
              {
                borderColor: revealed ? '#e15200' : isDarkMode ? '#3f3f46' : '#cbd5e1',
                backgroundColor: isDarkMode ? '#1c1917' : '#fff7ed',
              },
            ]}
            onLayout={handleCardLayout}
          >
            {/* Revealed Prize Layer Underneath */}
            <View style={s.prizeLayer}>
              <Text style={[s.congratsText, { color: '#e15200' }]}>{copy.congratsLabel}</Text>
              <View style={s.amountRow}>
                <Text style={[s.amountValue, { color: isDarkMode ? '#ffffff' : '#111827' }]}>
                  {formattedAmount}
                </Text>
                <Text style={[s.amountCurrency, { color: '#e15200' }]}>{copy.currency}</Text>
              </View>
              <Text style={[s.empNameText, { color: colors.textPrimary }]} numberOfLines={1}>
                {employeeName || reward.employee_name}
              </Text>
              <Text style={[s.cardCodeText, { color: colors.textSecondary }]}>
                {copy.cardIdLabel}: #{shortCode}
              </Text>
            </View>

            {/* Scratchable Foil Overlay (only when PENDING / not yet revealed) */}
            {!revealed && (
              <View style={s.foilOverlay} {...panResponder.panHandlers}>
                {Array.from({ length: ROWS }).map((_, rIdx) => (
                  <View key={`row-${rIdx}`} style={s.foilRow}>
                    {Array.from({ length: COLS }).map((__, cIdx) => {
                      const idx = rIdx * COLS + cIdx;
                      const isErased = scratchedTiles.has(idx);
                      const isAlt = (rIdx + cIdx) % 2 === 0;
                      return (
                        <View
                          key={`tile-${idx}`}
                          style={[
                            s.foilTile,
                            {
                              backgroundColor: isErased
                                ? 'transparent'
                                : isAlt
                                  ? '#27272a'
                                  : '#1f1f23',
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                ))}

                {/* Foil Prompt Badge (pointerEvents none so touches pass straight to PanResponder) */}
                {scratchedTiles.size < 4 && (
                  <View style={s.foilHintOverlay} pointerEvents="none">
                    <View style={s.foilHintBadge}>
                      <Ionicons name="hand-left-outline" size={20} color="#ff8d4c" />
                      <Text style={s.foilHintText}>{copy.scratchHint}</Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Status & Instruction Banner */}
          {!revealed ? (
            <Text style={[s.progressHint, { color: colors.textSecondary }]}>
              {scratchedTiles.size > 0 ? `${copy.scratchProgress} (${pct}%)` : copy.scratchHint}
            </Text>
          ) : (
            <View
              style={[
                s.supervisorBox,
                {
                  backgroundColor: isDarkMode ? 'rgba(16,185,129,0.12)' : '#ecfdf5',
                  borderColor: isDarkMode ? 'rgba(16,185,129,0.35)' : '#a7f3d0',
                },
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={isDarkMode ? '#34d399' : '#059669'}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    s.supervisorTitle,
                    { color: isDarkMode ? '#6ee7b7' : '#065f46', textAlign: isRTL ? 'right' : 'left' },
                  ]}
                >
                  {copy.showToSupervisor}
                </Text>
                <Text
                  style={[
                    s.supervisorSub,
                    { color: isDarkMode ? '#a7f3d0' : '#047857', textAlign: isRTL ? 'right' : 'left' },
                  ]}
                >
                  {copy.supervisorNote}
                </Text>
              </View>
            </View>
          )}

          <Text style={[s.separateNote, { color: colors.textSecondary }]}>
            {copy.separateFromSalary}
          </Text>

          {/* Bottom Dismiss Button (No X close button per AAMS guardrails) */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={[s.doneBtn, { backgroundColor: '#e15200' }]}
          >
            <Text style={s.doneBtnText}>{copy.closeBtn}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 14,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 4,
  },
  headerWrap: {
    alignItems: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  cardOuter: {
    height: 180,
    borderRadius: 20,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  prizeLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 4,
  },
  congratsText: {
    fontSize: 13,
    fontWeight: '800',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  amountValue: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  amountCurrency: {
    fontSize: 20,
    fontWeight: '900',
  },
  empNameText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  cardCodeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  foilOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
  },
  foilRow: {
    flex: 1,
    flexDirection: 'row',
  },
  foilTile: {
    flex: 1,
  },
  foilHintOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  foilHintBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,141,76,0.45)',
    borderRadius: 99,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  foilHintText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  progressHint: {
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  supervisorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  supervisorTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  supervisorSub: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  separateNote: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  doneBtn: {
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
});
