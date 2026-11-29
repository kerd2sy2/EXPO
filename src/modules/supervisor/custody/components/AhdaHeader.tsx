import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { formatImageUrl } from '../../../../services/api';

export interface AhdaHeaderProps {
  user: any;
  colors: ThemeColors;
  isDarkMode: boolean;
  activeBranchName?: string | null;
  canSwitchBranch?: boolean;
  onPressProfile: () => void;
  onPressDatePicker?: () => void;
  onResetToToday?: () => void;
  onPressBranchSelector?: () => void;
  onPressSearch?: () => void;
}

const getFirstAndLastName = (fullName?: string | null): string => {
  if (!fullName || typeof fullName !== 'string') return 'مسؤول العهدة';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'مسؤول العهدة';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1]}`;
};

const AhdaHeaderComponent: React.FC<AhdaHeaderProps> = ({
  user,
  colors,
  isDarkMode,
  activeBranchName,
  canSwitchBranch = false,
  onPressProfile,
  onPressDatePicker,
  onResetToToday,
  onPressBranchSelector,
  onPressSearch,
}) => {
  const [imgError, setImgError] = useState<boolean>(false);

  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  const handleCalendarPress = () => {
    const now = Date.now();
    const DOUBLE_TAP_WINDOW = 280;

    if (now - lastTapRef.current < DOUBLE_TAP_WINDOW) {
      // Double tap: cancel single tap timer and jump to today
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = 0;
      onResetToToday?.();
    } else {
      // First tap: start timer for single tap
      lastTapRef.current = now;
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = setTimeout(() => {
        singleTapTimerRef.current = null;
        lastTapRef.current = 0;
        onPressDatePicker?.();
      }, DOUBLE_TAP_WINDOW);
    }
  };

  const rawAvatar =
    user?.avatar ||
    user?.google_avatar ||
    user?.personal_image ||
    user?.photo ||
    user?.image ||
    user?.picture ||
    user?.employee?.personal_image ||
    user?.employee?.avatar ||
    user?.admin?.google_avatar ||
    user?.admin?.avatar ||
    null;
  const avatarUrl = formatImageUrl(rawAvatar);
  const rawName =
    user?.name ||
    user?.full_name ||
    user?.username ||
    user?.employee?.name ||
    user?.admin?.name ||
    'مسؤول العهدة';
  const employeeDisplayName = getFirstAndLastName(rawName);
  const branchDisplayName = activeBranchName || 'الفرع الأول';

  const fgColor = isDarkMode ? '#f5f5f5' : '#212121';
  const subFgColor = isDarkMode ? 'rgba(255, 255, 255, 0.72)' : '#6b7280';

  return (
    <View style={styles.headerContainer}>
      {/* Right Side: Avatar + Employee Name (First & Second) + Branch Name */}
      <View style={styles.headerRightGroup}>
        <TouchableOpacity
          style={styles.headerAvatarTouch}
          onPress={onPressProfile}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.headerAvatar,
              {
                backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.88)',
                borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.28)' : '#212121',
              },
            ]}
          >
            {avatarUrl && !imgError ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.headerAvatarImg}
                onError={() => setImgError(true)}
              />
            ) : (
              <Ionicons name="person" size={23} color={fgColor} />
            )}
          </View>
        </TouchableOpacity>

        <View style={styles.headerUserInfoCol}>
          <TouchableOpacity onPress={onPressProfile} activeOpacity={0.7} style={styles.headerNameRow}>
            <Text
              style={[
                styles.employeeNameText,
                {
                  color: fgColor,
                  fontSize:
                    employeeDisplayName.length > 20
                      ? 12
                      : employeeDisplayName.length > 15
                        ? 13.5
                        : 15,
                  flexShrink: 1,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.55}
              ellipsizeMode="clip"
            >
              {employeeDisplayName}
            </Text>
          </TouchableOpacity>

          {canSwitchBranch && onPressBranchSelector ? (
            <TouchableOpacity
              style={styles.branchRowNoBg}
              onPress={onPressBranchSelector}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="business-outline" size={12} color={subFgColor} />
              <Text
                style={[styles.branchTextNoBg, { color: subFgColor }]}
                numberOfLines={1}
              >
                {branchDisplayName}
              </Text>
              <Ionicons name="chevron-down" size={12} color={subFgColor} />
            </TouchableOpacity>
          ) : (
            <View style={styles.branchRowNoBg}>
              <Ionicons name="business-outline" size={12} color={subFgColor} />
              <Text
                style={[styles.branchTextNoBg, { color: subFgColor }]}
                numberOfLines={1}
              >
                {branchDisplayName}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Left Side: Header Actions (Zero background behind icons) */}
      <View style={styles.headerActions}>
        {onPressDatePicker && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleCalendarPress}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="calendar-outline" size={23} color={fgColor} />
          </TouchableOpacity>
        )}
        {onPressSearch && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onPressSearch}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="search-outline" size={23} color={fgColor} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export const AhdaHeader = React.memo(AhdaHeaderComponent);

const styles = StyleSheet.create({
  headerContainer: {
    height: 72,
    borderBottomWidth: 0,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'transparent',
  },
  headerNameRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
  },
  headerRightGroup: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerAvatarTouch: {
    padding: 0,
  },
  headerAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  headerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  headerUserInfoCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    flexShrink: 1,
  },
  employeeNameText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    textAlign: 'right',
  },
  branchRowNoBg: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'transparent',
  },
  branchTextNoBg: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionBtn: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
});
