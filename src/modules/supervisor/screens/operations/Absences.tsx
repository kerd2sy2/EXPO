import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ThemeColors, WorkSession } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import {
  SupervisorSearchModal,
  ActiveSearchChip,
} from '../../components/SupervisorSearchModal';
import { OrdersDatePickerModal } from '../orders-review/OrdersReviewModals';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';
import { AbsenceStatusModal } from '../../components/AbsenceStatusModal';
import {
  AbsenceDriverCard,
  ExcludedDriversSection,
} from '../../components/AbsenceDriverCard';
import { useAbsencesData } from './useAbsencesData';

interface AbsencesScreenProps {
  delegates: DelegateWithStatus[];
  branchSessions: WorkSession[];
  branchId?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onRefresh?: () => void;
  onScroll?: (event: any) => void;
}

export const AbsencesScreen: React.FC<AbsencesScreenProps> = React.memo(({
  delegates,
  branchSessions,
  branchId,
  colors,
  isDarkMode,
  isRTL,
  onRefresh,
  onScroll,
}) => {
  const {
    datePreset,
    setDatePreset,
    customDate,
    setCustomDate,
    calendarOpen,
    setCalendarOpen,
    search,
    setSearch,
    searchModalOpen,
    setSearchModalOpen,
    attendanceMap,
    statusModalTarget,
    setStatusModalTarget,
    loading,
    savingId,
    bulkSaving,
    selectedDateKey,
    isSelectedMonday,
    loadAttendance,
    getEffectiveWorkStatus,
    excludedDrivers,
    nonWorkingList,
    absentCandidatesCount,
    markedAbsentCount,
    setAttendanceStatus,
    handleChangeWorkStatus,
    handleMarkAllAbsent,
  } = useAbsencesData({ delegates, branchSessions, branchId, onRefresh });

  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      {/* Date Presets + Summary */}
      <View style={[styles.topControls, { borderBottomColor: colors.border, paddingTop: 84 }]}>
        <View style={[styles.presetRow, { flexDirection: rowDir }]}>
          {(
            [
              { key: 'today', label: 'اليوم' },
              { key: 'yesterday', label: 'أمس' },
              { key: 'twoDaysAgo', label: 'قبل أمس' },
            ] as const
          ).map((p) => {
            const active = !customDate && datePreset === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                activeOpacity={0.8}
                onPress={() => {
                  setCustomDate(null);
                  setDatePreset(p.key);
                }}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.presetText, { color: active ? '#ffffff' : colors.textPrimary }]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SupervisorSearchModal
          visible={searchModalOpen}
          title="بحث في الغيابات"
          placeholder="بحث بالاسم أو رقم المفتاح..."
          value={search}
          onChangeText={setSearch}
          onClose={() => setSearchModalOpen(false)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />

        <OrdersDatePickerModal
          visible={calendarOpen}
          selectedDate={customDate || selectedDateKey}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onSelectDate={(dateStr) => {
            setCustomDate(dateStr);
            setCalendarOpen(false);
          }}
          onClose={() => setCalendarOpen(false)}
        />

        <View style={[styles.summaryRow, { flexDirection: rowDir }]}>
          <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
            {selectedDateKey} • لم يخرجوا: {absentCandidatesCount} • مسجّل غياب: {markedAbsentCount}
          </Text>
          {absentCandidatesCount > markedAbsentCount && (
            <TouchableOpacity
              activeOpacity={0.82}
              disabled={bulkSaving}
              onPress={handleMarkAllAbsent}
              style={[styles.bulkBtn, { opacity: bulkSaving ? 0.6 : 1 }]}
            >
              {bulkSaving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.bulkBtnText}>تسجيل غياب للكل</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={nonWorkingList}
        keyExtractor={(item) => String(item.delegate.id)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              loadAttendance();
              onRefresh?.();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={76}
          />
        }
        ListEmptyComponent={
          <EmptyStateView
            title="لا يوجد غيابات في هذا اليوم"
            subtitle={`جميع المناديب خرجوا للعمل في ${selectedDateKey}`}
            colors={colors}
          />
        }
        renderItem={({ item }) => {
          const { delegate, weeklyOrders, isMondayDayOff, statusCode } = item;
          const empId = String(delegate.id);

          return (
            <AbsenceDriverCard
              delegate={delegate}
              weeklyOrders={weeklyOrders}
              isMondayDayOff={isMondayDayOff}
              isSelectedMonday={isSelectedMonday}
              statusCode={statusCode}
              isSaving={savingId === empId}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setStatusModalTarget(delegate);
              }}
              onLongPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                setStatusModalTarget(delegate);
              }}
            />
          );
        }}
        ListFooterComponent={
          <ExcludedDriversSection
            drivers={excludedDrivers}
            getWorkStatus={getEffectiveWorkStatus}
            colors={colors}
            isRTL={isRTL}
            onPressDriver={(d) => setStatusModalTarget(d)}
          />
        }
      />
      <AbsenceStatusModal
        visible={Boolean(statusModalTarget)}
        employeeName={statusModalTarget?.name || ''}
        currentStatus={statusModalTarget ? attendanceMap[String(statusModalTarget.id)]?.status : undefined}
        currentWorkStatus={statusModalTarget ? getEffectiveWorkStatus(statusModalTarget) : 'ACTIVE'}
        dateKey={selectedDateKey}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onSelectStatus={(code, note) => {
          if (!statusModalTarget) return;
          const id = String(statusModalTarget.id);
          setStatusModalTarget(null);
          setAttendanceStatus(id, code, note);
        }}
        onChangeWorkStatus={(ws) => {
          if (!statusModalTarget) return;
          handleChangeWorkStatus(String(statusModalTarget.id), ws);
        }}
        onClose={() => setStatusModalTarget(null)}
      />
      <ActiveSearchChip
        query={search}
        onClear={() => setSearch('')}
        onPress={() => setSearchModalOpen(true)}
        colors={colors}
        isRTL={isRTL}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  topControls: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, gap: 10 },
  presetRow: { gap: 8 },
  presetChip: { flex: 1, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  presetText: { fontSize: 13, fontWeight: '800' },
  searchBox: { height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  summaryRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  summaryText: { fontSize: 12, fontWeight: '700', flex: 1 },
  bulkBtn: { backgroundColor: '#dc2626', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  bulkBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  listContent: { padding: 16, paddingBottom: 15, gap: 10 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, gap: 8 },
  emptyTitle: { fontSize: 15.5, fontWeight: '800' },
  emptySub: { fontSize: 12.5, fontWeight: '600' },
});
