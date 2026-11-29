import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  TouchableOpacity,
  Keyboard,
  KeyboardEvent,
  Platform,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../../../types/delegate';

interface SupervisorSearchModalProps {
  visible: boolean;
  title?: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const SupervisorSearchModal: React.FC<SupervisorSearchModalProps> = ({
  visible,
  title = 'بحث سريع',
  placeholder,
  value,
  onChangeText,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 160);
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      const rawH = e?.endCoordinates?.height || 0;
      const screenH = Dimensions.get('screen').height;
      const screenY = e?.endCoordinates?.screenY || 0;
      const fromScreenY = screenY > 0 && screenY < screenH ? screenH - screenY : 0;
      setKeyboardHeight(Math.max(rawH, fromScreenY));
    });
    const subHide = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      clearTimeout(focusTimer);
      subShow.remove();
      subHide.remove();
    };
  }, [visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 20 : Math.max(insets.bottom, 20),
            },
          ]}
        >
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.textPrimary, textAlign }]}>{title}</Text>

          <View
            style={[
              styles.inputRow,
              {
                flexDirection: rowDir,
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f8fafc',
                borderColor: colors.primary + '55',
              },
            ]}
          >
            <Ionicons name="search-outline" size={20} color={colors.primary} />
            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={onChangeText}
              placeholder={placeholder}
              placeholderTextColor={colors.textSecondary}
              returnKeyType="search"
              onSubmitEditing={handleClose}
              style={[styles.input, { color: colors.textPrimary, textAlign }]}
            />
            {value.length > 0 && (
              <TouchableOpacity
                onPress={() => onChangeText('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={handleClose}
            style={[styles.applyBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="search" size={17} color="#ffffff" />
            <Text style={styles.applyBtnText}>عرض النتائج</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

interface ActiveSearchChipProps {
  query: string;
  onClear: () => void;
  onPress: () => void;
  colors: ThemeColors;
  isRTL: boolean;
}

export const ActiveSearchChip: React.FC<ActiveSearchChipProps> = ({
  query,
  onClear,
  onPress,
  colors,
  isRTL,
}) => {
  if (!query.trim()) return null;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  return (
    <View pointerEvents="box-none" style={styles.chipFloatWrap}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={[
          styles.chip,
          {
            flexDirection: rowDir,
            backgroundColor: colors.card,
            borderColor: colors.primary + '55',
          },
        ]}
      >
        <Ionicons name="search" size={14} color={colors.primary} />
        <Text style={[styles.chipText, { color: colors.textPrimary }]} numberOfLines={1}>
          {query.trim()}
        </Text>
        <TouchableOpacity
          onPress={onClear}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close-circle" size={18} color={colors.primary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  inputRow: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    height: 48,
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
  },
  applyBtn: {
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
  },
  chipFloatWrap: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 25,
  },
  chip: {
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxWidth: '88%',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
});
