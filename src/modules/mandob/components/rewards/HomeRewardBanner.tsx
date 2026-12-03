import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../../types/delegate';
import { ScratchRewardItem } from '../../../../services/api/rewardsApi';
import { getRewardCopy, formatRewardAmount } from './rewardCopy';

const RIYAL_SYMBOL = require('../../../../../assets/images/symbols/saudi_riyal.webp');

interface HomeRewardBannerProps {
  reward: ScratchRewardItem;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  onPress: () => void;
}

export const HomeRewardBanner: React.FC<HomeRewardBannerProps> = ({
  reward,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  onPress,
}) => {
  const copy = getRewardCopy(lang);
  const isRevealed = reward.status === 'SCRATCHED';

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[
        s.card,
        {
          flexDirection: isRTL ? 'row-reverse' : 'row',
          backgroundColor: isDarkMode ? 'rgba(225,82,0,0.14)' : '#fff7ed',
          borderColor: isDarkMode ? 'rgba(255,141,76,0.45)' : '#fdba74',
        },
      ]}
    >
      <View
        style={[
          s.iconBox,
          { backgroundColor: isDarkMode ? 'rgba(255,141,76,0.22)' : '#ffedd5' },
        ]}
      >
        <Ionicons
          name={isRevealed ? 'gift' : 'sparkles'}
          size={22}
          color={isDarkMode ? '#f5f5f5' : '#212121'}
        />
      </View>

      <View style={s.textCol}>
        <Text
          style={[
            s.title,
            { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
          ]}
          numberOfLines={1}
        >
          {isRevealed ? copy.homeRevealedTitle : copy.homePendingTitle}
        </Text>
        <Text
          style={[
            s.sub,
            { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
          ]}
          numberOfLines={1}
        >
          {isRevealed ? copy.homeRevealedSub : copy.homePendingSub}
        </Text>
      </View>

      {isRevealed ? (
        <View style={[s.amountPill, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Text style={s.amountPillText}>
            {formatRewardAmount(reward.amount, lang)}
          </Text>
          <Image
            source={RIYAL_SYMBOL}
            style={[s.riyalSmall, { tintColor: '#ffffff' }]}
            resizeMode="contain"
          />
        </View>
      ) : (
        <Ionicons
          name={isRTL ? 'chevron-back' : 'chevron-forward'}
          size={18}
          color="#e15200"
        />
      )}
    </TouchableOpacity>
  );
};

const s = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '900',
  },
  sub: {
    fontSize: 12,
    fontWeight: '600',
  },
  amountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e15200',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  amountPillText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  riyalSmall: {
    width: 14,
    height: 14,
  },
});
