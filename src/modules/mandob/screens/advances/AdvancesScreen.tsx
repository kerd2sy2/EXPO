import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  DeviceEventEmitter,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import {
  ADVANCES_COPY,
  EmployeeAdvanceItem,
  formatAdvanceDate,
  getAdvanceStatusMeta,
} from './advanceTypes';
import { NewAdvanceModal } from './NewAdvanceModal';
import { AdvanceDetailModal } from './AdvanceDetailModal';
import { advancesStyles as styles } from './advancesStyles';

interface AdvancesScreenProps {
  employee: EmployeeProfile;
  advances: EmployeeAdvanceItem[];
  monthlyLimit: number;
  usedThisMonth: number;
  remainingThisMonth: number;
  internetUsedThisMonth?: boolean;
  expectedSalary?: number;
  loading: boolean;
  onRefresh: () => void;
  topOffset: number;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

export const AdvancesScreen: React.FC<AdvancesScreenProps> = React.memo(({
  advances,
  monthlyLimit,
  usedThisMonth,
  remainingThisMonth,
  internetUsedThisMonth = false,
  expectedSalary = 0,
  loading,
  onRefresh,
  topOffset,
  onScroll,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const copy = ADVANCES_COPY[lang] || ADVANCES_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const [showNewModal, setShowNewModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [selectedAdvance, setSelectedAdvance] = useState<EmployeeAdvanceItem | null>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_NEW_ADVANCE', () => {
      setShowNewModal(true);
    });
    return () => sub.remove();
  }, []);

  const handleCreated = () => {
    setShowNewModal(false);
    setShowSuccess(true);
    onRefresh();
    DeviceEventEmitter.emit('AAMS_REFRESH_ADVANCES');
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent', paddingTop: topOffset }}>
      <ScrollView
        style={[styles.scrollView, { backgroundColor: 'transparent' }]}
        contentContainerStyle={[styles.scrollContent, { paddingTop: 12 }]}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {showSuccess && (
          <View
            style={[
              styles.successBanner,
              {
                flexDirection: rowDir,
                backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
                borderColor: isDarkMode ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={20} color="#10b981" />
            <Text style={[styles.successText, { color: isDarkMode ? '#6ee7b7' : '#047857', textAlign }]}>
              {copy.successBanner}
            </Text>
          </View>
        )}

        {loading && advances.length === 0 ? (
          <View style={styles.emptyFullWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : advances.length === 0 ? (
          <View style={styles.emptyFullWrap}>
            <LottieView
              source={require('../../../../../assets/animations/lottie/empty_invoices.lottie')}
              autoPlay
              loop
              style={styles.emptyLottie}
            />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{copy.emptyTitle}</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{copy.emptySub}</Text>
          </View>
        ) : (
          advances.map((item) => {
            const st = getAdvanceStatusMeta(item.status, copy);
            const rawStatus = String(item.status || '').toLowerCase();
            const isDisbursed = rawStatus === 'disbursed';
            const isApproved = rawStatus === 'approved';
            const isRejected = rawStatus === 'rejected';
            const actor = isDisbursed
              ? item.disbursed_by_name || item.approved_by_name
              : isApproved
                ? item.approved_by_name
                : isRejected
                  ? item.rejected_by_name
                  : '';
            const amt = Number(item.amount) || 0;
            const notDeductedText =
              lang === 'en'
                ? 'Not deducted from salary'
                : lang === 'ur'
                  ? 'تنخواہ سے منہا نہیں'
                  : lang === 'bn'
                    ? 'বেতন থেকে কর্তন নয়'
                    : 'لا تُخصم من الراتب';
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.78}
                onPress={() => setSelectedAdvance(item)}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isDisbursed
                      ? isDarkMode
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#bbf7d0'
                      : colors.border,
                  },
                ]}
              >
                <View style={[styles.itemTopRow, { flexDirection: rowDir }]}>
                  <View style={{ flex: 1, flexDirection: rowDir, alignItems: 'center', gap: 10 }}>
                    <View
                      style={[
                        styles.itemIconBox,
                        {
                          backgroundColor:
                            item.type === 'internet_advance'
                              ? isDarkMode
                                ? 'rgba(37, 99, 235, 0.16)'
                                : '#eff6ff'
                              : isDarkMode
                                ? 'rgba(16, 185, 129, 0.16)'
                                : '#ecfdf5',
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.type === 'internet_advance' ? 'wifi' : 'cash-outline'}
                        size={20}
                        color={isDarkMode ? '#f5f5f5' : '#212121'}
                      />
                    </View>
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={[styles.itemAmount, { color: colors.textPrimary }]}>
                        {amt.toLocaleString('en-US')} {copy.sar}
                      </Text>
                      {item.type === 'internet_advance' && (
                        <Text
                          style={[styles.itemType, { color: '#2563eb', textAlign }]}
                          numberOfLines={1}
                        >
                          {notDeductedText}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { flexDirection: rowDir, backgroundColor: st.bg }]}>
                    {isDisbursed && <Ionicons name="checkmark-circle" size={13} color={st.color} />}
                    <Text style={[styles.statusBadgeText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>

                {isApproved && !!item.disbursement_at && (
                  <View
                    style={[
                      styles.scheduleStrip,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isDarkMode ? 'rgba(37, 99, 235, 0.14)' : '#eff6ff',
                      },
                    ]}
                  >
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6 }}>
                      <Ionicons name="calendar-outline" size={14} color="#2563eb" />
                      <Text style={styles.scheduleLabel}>{copy.scheduledLabel.replace(':', '')}</Text>
                    </View>
                    <Text style={styles.scheduleValue}>
                      {formatAdvanceDate(item.disbursement_at, lang)}
                      {item.disbursement_at.includes('T') ? ` • ${item.disbursement_at.split('T')[1].slice(0, 5)}` : ''}
                    </Text>
                  </View>
                )}

                {!!item.notes && (
                  <Text style={[styles.itemNotes, { color: colors.textSecondary, textAlign }]}>
                    {item.notes}
                  </Text>
                )}

                <View
                  style={[
                    styles.itemFooterRow,
                    {
                      flexDirection: rowDir,
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                    },
                  ]}
                >
                  <View style={{ flex: 1, flexDirection: rowDir, alignItems: 'center', gap: 5 }}>
                    {!!actor && (
                      <Ionicons name="person-circle-outline" size={14} color={colors.textSecondary} />
                    )}
                    <Text
                      style={[styles.itemActor, { color: colors.textSecondary, textAlign }]}
                      numberOfLines={1}
                    >
                      {actor ? `${copy.byLabel} ${actor}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.itemDate, { color: colors.textSecondary }]}>
                    {formatAdvanceDate(item.disbursed_at || item.created_at, lang)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <NewAdvanceModal
        visible={showNewModal}
        remainingThisMonth={remainingThisMonth}
        internetUsedThisMonth={internetUsedThisMonth}
        expectedSalary={expectedSalary}
        onCreated={handleCreated}
        onClose={() => setShowNewModal(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />

      <AdvanceDetailModal
        item={selectedAdvance}
        onClose={() => setSelectedAdvance(null)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
    </View>
  );
});
