import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  Linking,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import {
  SupervisorSearchModal,
  ActiveSearchChip,
} from '../../components/SupervisorSearchModal';
import { fieldStyles as styles } from './fieldStyles';
import { FieldFilter, filterAndSortFieldDelegates } from './fieldHelpers';
import { FieldDelegateCard } from './FieldDelegateCard';
import { FieldOverrideModal } from './FieldOverrideModal';
import { FieldFilterModal } from './FieldFilterModal';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';

interface FieldScreenProps {
  delegates: DelegateWithStatus[];
  vehicles?: VehicleItem[];
  loading: boolean;
  onRefresh: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onOverrideSuccess: (employeeId?: string, wasStart?: boolean) => void;
  onScroll?: (event: any) => void;
}

export const FieldScreen: React.FC<FieldScreenProps> = React.memo(({
  delegates,
  vehicles = [],
  loading,
  onRefresh,
  colors,
  isDarkMode,
  isRTL,
  onOverrideSuccess,
  onScroll,
}) => {
  const [filter, setFilter] = useState<FieldFilter>('all');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    const subSearch = DeviceEventEmitter.addListener('AAMS_OPEN_SUPERVISOR_SEARCH', (tab: string) => {
      if (tab === 'field') setSearchModalOpen(true);
    });
    const subFilter = DeviceEventEmitter.addListener('AAMS_OPEN_FIELD_FILTER', () => {
      setFilterModalOpen(true);
    });
    return () => {
      subSearch.remove();
      subFilter.remove();
    };
  }, []);
  const [selectedDelegate, setSelectedDelegate] = useState<DelegateWithStatus | null>(null);
  const [overrideMode, setOverrideMode] = useState<'start' | 'end' | null>(null);

  const [overrideEndedIds, setOverrideEndedIds] = useState<Set<string>>(new Set());
  const [overrideStartedIds, setOverrideStartedIds] = useState<Set<string>>(new Set());

  const isDelegateActuallyWorking = useCallback(
    (d: DelegateWithStatus) => {
      const id = String(d.id);
      if (overrideEndedIds.has(id)) return false;
      if (overrideStartedIds.has(id)) return true;
      return Boolean(d.is_working);
    },
    [overrideEndedIds, overrideStartedIds]
  );

  const counts = useMemo(() => {
    const working = delegates.filter(isDelegateActuallyWorking).length;
    const finished = delegates.filter((d) => !isDelegateActuallyWorking(d) && Boolean(d.finished_today)).length;
    const today = working + finished;
    return { all: delegates.length, today, working, finished };
  }, [delegates, isDelegateActuallyWorking]);

  const filteredDelegates = useMemo(
    () => filterAndSortFieldDelegates(delegates, filter, searchQuery, isDelegateActuallyWorking),
    [delegates, filter, searchQuery, isDelegateActuallyWorking]
  );

  const openOverride = useCallback((d: DelegateWithStatus, mode: 'start' | 'end') => {
    setSelectedDelegate(d);
    setOverrideMode(mode);
  }, []);

  const handleCall = useCallback((phone?: string) => {
    if (!phone) {
      showBottomAlert({
        type: 'warning',
        title: 'تنبيه',
        message: 'لا يوجد رقم جوال مسجل لهذا المندوب.',
      });
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {});
  }, []);

  const handleWhatsApp = useCallback((phone?: string) => {
    if (!phone) {
      showBottomAlert({
        type: 'warning',
        title: 'تنبيه',
        message: 'لا يوجد رقم جوال مسجل لهذا المندوب.',
      });
      return;
    }
    const cleanPhone = toEnglishDigits(phone).replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('05')
      ? `966${cleanPhone.slice(1)}`
      : cleanPhone.startsWith('5')
      ? `966${cleanPhone}`
      : cleanPhone;
    Linking.openURL(`https://wa.me/${intlPhone}`).catch(() => {});
  }, []);

  const handleOverrideCompleted = useCallback(
    (targetEmpId: string, _dName: string, wasStart: boolean) => {
      if (wasStart) {
        setOverrideStartedIds((prev) => new Set(prev).add(targetEmpId));
        setOverrideEndedIds((prev) => {
          const next = new Set(prev);
          next.delete(targetEmpId);
          return next;
        });
      } else {
        setOverrideEndedIds((prev) => new Set(prev).add(targetEmpId));
        setOverrideStartedIds((prev) => {
          const next = new Set(prev);
          next.delete(targetEmpId);
          return next;
        });
      }

      setSelectedDelegate(null);
      setOverrideMode(null);
      onOverrideSuccess(targetEmpId, wasStart);
    },
    [onOverrideSuccess]
  );

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <SupervisorSearchModal
        visible={searchModalOpen}
        title="بحث في الميدان"
        placeholder="ابحث برقم المفتاح، اسم المندوب، أو رقم اللوحة..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        onClose={() => setSearchModalOpen(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />

      <FieldFilterModal
        visible={filterModalOpen}
        activeFilter={filter}
        counts={counts}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onSelectFilter={setFilter}
        onClose={() => setFilterModalOpen(false)}
      />

      <ModuleErrorBoundary moduleName="قائمة الميدان" colors={colors} onReset={onRefresh}>
        <FlatList
          data={filteredDelegates}
          keyExtractor={(item) => String(item.id)}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <ModuleErrorBoundary moduleName={`بطاقة ${item.name || 'مندوب'}`} colors={colors}>
              <FieldDelegateCard
                delegate={item}
                isWorking={isDelegateActuallyWorking(item)}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                onCall={handleCall}
                onWhatsApp={handleWhatsApp}
                onOpenOverride={openOverride}
              />
            </ModuleErrorBoundary>
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: 84 },
            filteredDelegates.length === 0 && { flexGrow: 1, justifyContent: 'center' },
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressViewOffset={76}
            />
          }
          ListEmptyComponent={
            <EmptyStateView
              title={
                searchQuery.trim()
                  ? 'لا يوجد مناديب مطابقون للبحث'
                  : filter === 'all'
                  ? 'لا يوجد مناديب مسجلون في الفرع'
                  : filter === 'working'
                  ? 'لا يوجد مناديب يعملون الآن'
                  : filter === 'finished'
                  ? 'لا يوجد مناديب أنهوا الشفت اليوم'
                  : 'لا يوجد مناديب سجلوا حضورهم اليوم'
              }
              subtitle="ستظهر حركة المناديب هنا فور بدء الورديات"
              colors={colors}
            />
          }
        />
      </ModuleErrorBoundary>

      <ModuleErrorBoundary
        moduleName="نافذة التدخل الميداني"
        colors={colors}
        onReset={() => {
          setSelectedDelegate(null);
          setOverrideMode(null);
        }}
      >
        <FieldOverrideModal
          delegate={selectedDelegate}
          mode={overrideMode}
          vehicles={vehicles}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onClose={() => {
            setSelectedDelegate(null);
            setOverrideMode(null);
          }}
          onSuccess={handleOverrideCompleted}
        />
      </ModuleErrorBoundary>
      <ActiveSearchChip
        query={searchQuery}
        onClear={() => setSearchQuery('')}
        onPress={() => setSearchModalOpen(true)}
        colors={colors}
        isRTL={isRTL}
      />
    </View>
  );
});
