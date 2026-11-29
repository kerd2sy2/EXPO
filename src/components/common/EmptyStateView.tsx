import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import LottieView from 'lottie-react-native';
import { ThemeColors } from '../../types/delegate';

export type EmptyLottieVariant = 'empty' | 'notifications' | 'oil';

const LOTTIE_SOURCES: Record<EmptyLottieVariant, any> = {
  empty: require('../../../assets/animations/lottie/empty_invoices.lottie'),
  notifications: require('../../../assets/animations/lottie/notifications_empty.lottie'),
  oil: require('../../../assets/animations/lottie/oil_maintenance.lottie'),
};

interface EmptyStateViewProps {
  title: string;
  subtitle?: string;
  colors: ThemeColors;
  variant?: EmptyLottieVariant;
  size?: number;
  style?: ViewStyle;
}

export const EmptyStateView: React.FC<EmptyStateViewProps> = React.memo(({
  title,
  subtitle,
  colors,
  variant = 'empty',
  size = 185,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <LottieView
        source={LOTTIE_SOURCES[variant]}
        autoPlay
        loop
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {Boolean(subtitle) && (
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 19,
  },
});
