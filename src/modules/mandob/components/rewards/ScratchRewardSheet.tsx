import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  Animated,
  Image,
  StyleSheet,
} from 'react-native';
import LottieView from 'lottie-react-native';
import { Ionicons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../../types/delegate';
import { ScratchRewardItem } from '../../../../services/api/rewardsApi';
import { getRewardCopy, formatRewardAmount } from './rewardCopy';
import { ScratchFoilCanvas } from './ScratchFoilCanvas';

const RIYAL_SYMBOL = require('../../../../../assets/images/symbols/saudi_riyal.webp');
const CONFETTI_LOTTIE = require('../../../../../assets/animations/lottie/celebration_confetti.lottie');
const BANKNOTE_IMAGES: Record<number, any> = {
  5: require('../../../../../assets/images/banknote/5.png'),
  10: require('../../../../../assets/images/banknote/10.png'),
  20: require('../../../../../assets/images/banknote/20.png'),
  100: require('../../../../../assets/images/banknote/100.png'),
  200: require('../../../../../assets/images/banknote/200.png'),
  500: require('../../../../../assets/images/banknote/500.png'),
};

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
  const [revealed, setRevealed] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const prizeScale = useRef(new Animated.Value(1)).current;
  const lottieRef = useRef<LottieView | null>(null);

  useEffect(() => {
    if (!reward) return;
    const isAlreadyScratched = reward.status === 'SCRATCHED';
    setRevealed(isAlreadyScratched);
    setShowConfetti(isAlreadyScratched && visible);
    prizeScale.setValue(1);
  }, [reward?.id, reward?.status, visible, prizeScale]);

  const handleRevealComplete = useCallback(() => {
    if (!reward) return;
    setRevealed(true);
    setShowConfetti(true);
    prizeScale.setValue(0.84);
    Animated.spring(prizeScale, {
      toValue: 1,
      friction: 5,
      tension: 115,
      useNativeDriver: true,
    }).start();
    onScratched(reward);
  }, [reward, onScratched, prizeScale]);

  if (!reward) return null;

  const roundedAmount = Math.round(Number(reward.amount || 0));
  const banknoteSource = BANKNOTE_IMAGES[roundedAmount] || null;
  const formattedAmount = formatRewardAmount(reward.amount, lang);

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
          {/* Minimal Drag Handle */}
          <View style={[s.handle, { backgroundColor: isDarkMode ? '#3f3f46' : '#d4d4d8' }]} />

          {/* Simple 1-Line Title */}
          <Text style={[s.title, { color: colors.textPrimary }]}>
            {revealed ? copy.sheetTitleRevealed : copy.sheetTitlePending}
          </Text>

          {/* Hero Scratch Card — completely frameless once banknote is revealed */}
          <View
            style={[
              s.cardOuter,
              revealed && banknoteSource
                ? {
                    borderWidth: 0,
                    backgroundColor: 'transparent',
                    overflow: 'visible',
                  }
                : {
                    borderColor: revealed ? '#e15200' : isDarkMode ? '#3f3f46' : '#e5e7eb',
                    backgroundColor: isDarkMode ? '#1c1917' : '#fff7ed',
                  },
            ]}
          >
            {/* Celebration Confetti Lottie inside the Card */}
            {showConfetti && (
              <View pointerEvents="none" style={s.confettiOverlay}>
                <LottieView
                  ref={lottieRef}
                  source={CONFETTI_LOTTIE}
                  autoPlay
                  loop={false}
                  resizeMode="cover"
                  style={StyleSheet.absoluteFill}
                />
              </View>
            )}

            {/* Revealed Prize Layer — Real Saudi Banknote */}
            <Animated.View style={[s.prizeLayer, { transform: [{ scale: prizeScale }] }]}>
              {banknoteSource ? (
                <View style={s.banknoteWrap}>
                  <Image
                    source={banknoteSource}
                    style={s.banknoteImg}
                    resizeMode="cover"
                  />
                </View>
              ) : (
                <View style={[s.amountRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Text style={[s.amountValue, { color: isDarkMode ? '#ffffff' : '#111827' }]}>
                    {formattedAmount}
                  </Text>
                  <Image
                    source={RIYAL_SYMBOL}
                    style={[s.riyalIcon, { tintColor: '#e15200' }]}
                    resizeMode="contain"
                  />
                </View>
              )}
              {!!reward.note && (
                <Text style={[s.noteText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {reward.note}
                </Text>
              )}
            </Animated.View>

            {/* Organic Scratch Foil */}
            <ScratchFoilCanvas
              hintText={copy.scratchHint}
              revealed={revealed}
              onRevealComplete={handleRevealComplete}
            />
          </View>

          {/* Polished Instruction Pill / Hint */}
          {revealed ? (
            <View
              style={[
                s.supervisorPill,
                {
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  backgroundColor: isDarkMode
                    ? 'rgba(16, 185, 129, 0.14)'
                    : 'rgba(16, 185, 129, 0.10)',
                  borderColor: isDarkMode
                    ? 'rgba(52, 211, 153, 0.30)'
                    : 'rgba(16, 185, 129, 0.28)',
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={isDarkMode ? '#34d399' : '#059669'}
              />
              <Text
                style={[
                  s.supervisorPillText,
                  { color: isDarkMode ? '#6ee7b7' : '#047857' },
                ]}
              >
                {copy.showToSupervisor}
              </Text>
            </View>
          ) : (
            <Text style={[s.footerHint, { color: colors.textSecondary }]}>
              {copy.scratchHint}
            </Text>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={[
              s.doneBtn,
              {
                experimental_backgroundImage:
                  'linear-gradient(90deg, #ff8d4c 0%, #e15200 100%)',
              } as any,
            ]}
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
    backgroundColor: 'rgba(0,0,0,0.56)',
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
    width: 42,
    height: 4.5,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  cardOuter: {
    height: 200,
    borderRadius: 22,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  confettiOverlay: {
    position: 'absolute',
    top: -12,
    left: -12,
    right: -12,
    bottom: -12,
    zIndex: 5,
  },
  prizeLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 6,
  },
  banknoteWrap: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banknoteImg: {
    width: '100%',
    aspectRatio: 2.22,
    maxHeight: 172,
    borderRadius: 12,
    overflow: 'hidden',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  amountValue: {
    fontSize: 50,
    fontWeight: '900',
    letterSpacing: -1,
  },
  riyalIcon: {
    width: 34,
    height: 34,
  },
  empNameText: {
    fontSize: 15,
    fontWeight: '800',
  },
  noteText: {
    fontSize: 12,
    fontWeight: '600',
  },
  supervisorPill: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  supervisorPillText: {
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  footerHint: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  doneBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#e15200',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
});
