import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WorkSession, TabType, ThemeColors } from '../../../../../types/delegate';
import { ModuleErrorBoundary } from '../../../../../components/error-boundaries/ModuleErrorBoundary';
import { ShiftCardSkeleton } from './ShiftCardSkeleton';
import { formatSessionElapsed, useSessionTimer } from '../../../hooks/useSessionTimer';
import { AAMS_BUTTON_GRADIENT } from '../../../../../constants/delegateTheme';

interface HomeShiftQuickCardProps {
  activeSession: WorkSession | null;
  isSessionSyncing?: boolean;
  elapsedTime?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  onNavigateToTab: (tab: TabType) => void;
  onStartShiftClick?: () => void;
}

export const HomeShiftQuickCard: React.FC<HomeShiftQuickCardProps> = React.memo(({
  activeSession,
  isSessionSyncing = false,
  elapsedTime,
  colors,
  isDarkMode,
  isRTL,
  t,
  onNavigateToTab,
  onStartShiftClick,
}) => {
  const { elapsedTime: liveElapsedTime } = useSessionTimer(activeSession);

  if (isSessionSyncing && !activeSession) {
    return (
      <ShiftCardSkeleton
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />
    );
  }

  const candidateTimer =
    elapsedTime && elapsedTime !== '00:00:00' ? elapsedTime : liveElapsedTime;
  const displayTimer =
    candidateTimer && candidateTimer !== '00:00:00'
      ? candidateTimer
      : formatSessionElapsed(activeSession?.start_time);

  const isActive = Boolean(activeSession);

  if (!isActive) {
    return (
      <ModuleErrorBoundary moduleName="كرت إدارة الدوام" colors={colors}>
        <TouchableOpacity
          style={[
            styles.primaryStartBtn,
            AAMS_BUTTON_GRADIENT,
            {
              borderColor: 'rgba(255, 141, 76, 0.45)',
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
          activeOpacity={0.88}
          onPress={() => {
            if (onStartShiftClick) {
              onStartShiftClick();
            } else {
              onNavigateToTab('shift');
            }
          }}
        >
          <View style={[styles.startIconCircle, { backgroundColor: 'rgba(255, 255, 255, 0.22)' }]}>
            <Ionicons name="play-outline" size={20} color="#ffffff" />
          </View>
          <View style={styles.quickCardTextCol}>
            <Text
              style={[
                styles.primaryStartTitle,
                { color: '#ffffff', textAlign: isRTL ? 'right' : 'left' },
              ]}
              numberOfLines={1}
            >
              {t.quickShiftTitle || 'بدء الدوام'}
            </Text>
            <Text
              style={[
                styles.primaryStartSub,
                { color: 'rgba(255, 255, 255, 0.88)', textAlign: isRTL ? 'right' : 'left' },
              ]}
              numberOfLines={1}
            >
              {t.quickShiftSub || 'تسجيل قراءات العدادات والتقاط الصور'}
            </Text>
          </View>
          <Ionicons
            name={isRTL ? 'chevron-back' : 'chevron-forward'}
            size={20}
            color="#ffffff"
          />
        </TouchableOpacity>
      </ModuleErrorBoundary>
    );
  }

  return (
    <ModuleErrorBoundary moduleName="كرت إدارة الدوام" colors={colors}>
      <TouchableOpacity
        style={[
          styles.activeShiftCard,
          {
            backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
            borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
        ]}
        activeOpacity={0.85}
        onPress={() => onNavigateToTab('shift')}
      >
        <View
          style={[
            styles.activeIconCircle,
            { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.22)' : '#fee2e2' },
          ]}
        >
          <Ionicons name="stop" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
        </View>
        <View style={styles.quickCardTextCol}>
          <Text
            style={[
              styles.activeShiftTitle,
              { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
            ]}
          >
            {t.endShiftNow}
          </Text>
          <Text
            style={[
              styles.activeShiftTimer,
              {
                color: isDarkMode ? '#fca5a5' : '#dc2626',
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
          >
            {`${t.durationLabel}: ${displayTimer}`}
          </Text>
        </View>
        <View style={styles.endPill}>
          <Text style={styles.endPillText}>{t.endShiftBtnShort || 'إنهاء'}</Text>
        </View>
      </TouchableOpacity>
    </ModuleErrorBoundary>
  );
});

const styles = StyleSheet.create({
  primaryStartBtn: {
    minHeight: 70,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  startIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryStartTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  primaryStartSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  activeShiftCard: {
    minHeight: 70,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  activeIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCardTextCol: {
    flex: 1,
  },
  activeShiftTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  activeShiftTimer: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  endPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(220, 38, 38, 0.14)',
  },
  endPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#dc2626',
  },
});
