import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../types/delegate';

export interface SmartPasswordInputProps {
  label: string;
  placeholder: string;
  value: string;
  showPassword: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  alignText: 'left' | 'right';
  writeDir: 'rtl' | 'ltr';
  errorTrigger?: number;
  hasError?: boolean;
  autoFocus?: boolean;
  normalizeDigits: (str: string) => string;
  onChangePassword: (val: string) => void;
  onToggleShowPassword: () => void;
  onSubmit: () => void;
}

export const SmartPasswordInput: React.FC<SmartPasswordInputProps> = React.memo(({
  label,
  placeholder,
  value,
  showPassword,
  colors,
  isDarkMode,
  isRTL,
  alignText,
  writeDir,
  errorTrigger = 0,
  hasError = false,
  autoFocus = false,
  normalizeDigits,
  onChangePassword,
  onToggleShowPassword,
  onSubmit,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const lastTriggerRef = useRef(errorTrigger);

  useEffect(() => {
    if (errorTrigger > 0 && errorTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = errorTrigger;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -5, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 45, useNativeDriver: true }),
      ]).start();
    }
  }, [errorTrigger, shakeAnim]);

  const handleToggleEye = () => {
    Haptics.selectionAsync().catch(() => {});
    onToggleShowPassword();
  };

  const handleClear = () => {
    Haptics.selectionAsync().catch(() => {});
    onChangePassword('');
  };

  const borderColor = hasError
    ? '#ef4444'
    : isFocused
      ? colors.primary
      : colors.inputBorder;

  const containerBg = hasError
    ? isDarkMode
      ? 'rgba(239, 68, 68, 0.10)'
      : 'rgba(239, 68, 68, 0.04)'
    : isFocused
      ? isDarkMode
        ? 'rgba(255, 141, 76, 0.08)'
        : 'rgba(225, 82, 0, 0.04)'
      : colors.inputBg;

  const lockColor = hasError
    ? '#ef4444'
    : isFocused
      ? colors.primary
      : colors.textSecondary;

  return (
    <View style={styles.formGroup}>
      <Text
        style={[
          styles.label,
          { color: hasError ? '#ef4444' : colors.textPrimary, textAlign: alignText, writingDirection: writeDir },
        ]}
      >
        {label}
      </Text>

      <Animated.View
        style={[
          styles.inputContainer,
          {
            backgroundColor: containerBg,
            borderColor,
            borderWidth: isFocused || hasError ? 1.5 : 1,
            flexDirection: isRTL ? 'row-reverse' : 'row',
            transform: [{ translateX: shakeAnim }],
          },
        ]}
      >
        <View style={styles.iconBox}>
          <Ionicons name="lock-closed-outline" size={18} color={lockColor} />
        </View>

        <TextInput
          style={[
            styles.input,
            { color: colors.textPrimary, textAlign: alignText, writingDirection: writeDir },
          ]}
          placeholder={placeholder}
          placeholderTextColor="#94a3b8"
          value={value}
          onChangeText={(val) => {
            const clean = normalizeDigits(val).replace(/[^0-9]/g, '');
            onChangePassword(clean);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType="number-pad"
          autoCapitalize="none"
          autoComplete="password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          secureTextEntry={!showPassword}
          autoFocus={autoFocus}
        />

        {value.length > 0 ? (
          <TouchableOpacity
            onPress={handleClear}
            style={styles.actionBtn}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            accessibilityLabel="Clear password"
          >
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={handleToggleEye}
          style={styles.actionBtn}
          hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
        >
          <Feather
            name={showPassword ? 'eye' : 'eye-off'}
            size={18}
            color={isFocused ? colors.primary : colors.textSecondary}
          />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputContainer: {
    height: 52,
    borderRadius: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
  },
  actionBtn: {
    width: 30,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
