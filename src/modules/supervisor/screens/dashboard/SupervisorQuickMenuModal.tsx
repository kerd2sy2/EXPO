import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../../../../types/delegate';
import { DashboardShortcutItem } from './DashboardDistributionAndShortcuts';

interface SupervisorQuickMenuModalProps {
  visible: boolean;
  items: DashboardShortcutItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
}

export const SupervisorQuickMenuModal: React.FC<SupervisorQuickMenuModalProps> = ({
  visible,
  items,
  colors,
  isDarkMode,
  isRTL,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const tileBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';

  if (!visible) return null;

  const rows: DashboardShortcutItem[][] = [];
  for (let i = 0; i < items.length; i += 3) {
    rows.push(items.slice(i, i + 3));
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 10, 20),
            },
          ]}
        >
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />
          <Text style={[styles.sheetTitle, { color: colors.textPrimary, textAlign }]}>
            الأقسام والاختصارات
          </Text>

          <View style={styles.rowsContainer}>
            {rows.map((row, rowIdx) => {
              const isLastRow = rowIdx === rows.length - 1;
              return (
                <View key={rowIdx} style={[styles.row, { flexDirection: rowDir }]}>
                  {row.map((item, colIdx) => {
                    const isLastItem = isLastRow && colIdx === row.length - 1;
                    const isWideFeatured = isLastItem && row.length < 3;
                    const flexWeight = isWideFeatured ? 4 - row.length : 1;
                    const accentColor = colors.primary;

                    return (
                      <TouchableOpacity
                        key={item.title}
                        activeOpacity={0.75}
                        onPress={() => {
                          onClose();
                          setTimeout(() => item.onPress(), 110);
                        }}
                        style={[
                          isWideFeatured ? styles.wideTile : styles.tile,
                          {
                            flex: flexWeight,
                            flexDirection: isWideFeatured ? rowDir : 'column',
                            backgroundColor: isWideFeatured
                              ? isDarkMode
                                ? `${accentColor}22`
                                : `${accentColor}12`
                              : tileBg,
                            borderColor: isWideFeatured ? `${accentColor}55` : colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.iconBox,
                            { backgroundColor: isDarkMode ? item.color + '29' : item.color + '20' },
                          ]}
                        >
                          <Ionicons
                            name={item.icon as any}
                            size={19}
                            color={iconInk}
                          />
                        </View>
                        {isWideFeatured ? (
                          <>
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text
                                style={[styles.wideTitle, { color: accentColor, textAlign }]}
                                numberOfLines={1}
                              >
                                {item.title}
                              </Text>
                              {!!item.sub && (
                                <Text
                                  style={[styles.wideSub, { color: colors.textSecondary, textAlign }]}
                                  numberOfLines={1}
                                >
                                  {item.sub}
                                </Text>
                              )}
                            </View>
                            <Ionicons
                              name={isRTL ? 'chevron-back' : 'chevron-forward'}
                              size={16}
                              color={accentColor}
                            />
                          </>
                        ) : (
                          <Text
                            style={[styles.tileTitle, { color: colors.textPrimary }]}
                            numberOfLines={1}
                          >
                            {item.title}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  sheetTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  rowsContainer: {
    gap: 8,
  },
  row: {
    gap: 8,
  },
  tile: {
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  wideTile: {
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  wideTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  wideSub: {
    fontSize: 10.5,
    fontWeight: '600',
  },
});
