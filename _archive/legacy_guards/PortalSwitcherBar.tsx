import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppPortalType, ThemeColors, EmployeeProfile } from '../../types/delegate';
import { PORTAL_DEFINITIONS, getAvailablePortals } from '../../guards';

interface PortalSwitcherBarProps {
  currentPortal: AppPortalType;
  onSelectPortal: (portal: AppPortalType) => void;
  employee: EmployeeProfile | null | undefined;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const PortalSwitcherBar: React.FC<PortalSwitcherBarProps> = ({
  currentPortal,
  onSelectPortal,
  employee,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const availablePortals = useMemo(() => getAvailablePortals(employee), [employee]);

  // If user only has access to one portal (e.g. standard Driver), hide the switcher completely
  if (availablePortals.length <= 1) {
    return null;
  }

  const handlePress = (portal: AppPortalType) => {
    if (portal === currentPortal) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onSelectPortal(portal);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(241, 245, 249, 0.95)',
          borderColor: isDarkMode ? 'rgba(51, 65, 85, 0.7)' : 'rgba(226, 232, 240, 0.9)',
        },
      ]}
    >
      <View style={[styles.segmentTrack, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {availablePortals.map((portalKey) => {
          const def = PORTAL_DEFINITIONS[portalKey];
          const isActive = currentPortal === portalKey;

          return (
            <TouchableOpacity
              key={portalKey}
              activeOpacity={0.8}
              onPress={() => handlePress(portalKey)}
              style={[
                styles.segmentItem,
                isActive && [
                  styles.segmentItemActive,
                  {
                    backgroundColor: colors.primary,
                    shadowColor: colors.primary,
                  },
                ],
              ]}
            >
              <Ionicons
                name={def.icon as any}
                size={16}
                color={isActive ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#64748B'}
                style={{ marginHorizontal: 4 }}
              />
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: isActive ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#475569',
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
                numberOfLines={1}
              >
                {def.nameAr}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    marginHorizontal: 12,
    marginBottom: 6,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  segmentTrack: {
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  segmentItemActive: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  segmentText: {
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  },
});
