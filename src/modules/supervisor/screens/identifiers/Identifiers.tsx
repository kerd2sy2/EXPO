import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  DeviceEventEmitter,
  Platform,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { targetApi } from '../../../../services/core/targetApi';
import { formatImageUrl } from '../../../../services/api';
import { IdentifierPerformance } from '../../../../types/target';
import { PLATFORM_LOGOS } from '../../modals/edit-employee/helpers';
import {
  SupervisorSearchModal,
  ActiveSearchChip,
} from '../../components/SupervisorSearchModal';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';
import {
  buildEnrichedIdentifiers,
  computeIdentifierCounts,
  EnrichedIdentifier,
  filterEnrichedIdentifiers,
  formatArabicDayHour,
  IdentifierStatusFilter,
} from './identifiersHelpers';
import { IdentifierFilterModal } from './IdentifierFilterModal';
import { IdentifierHistoryModal } from './IdentifierHistoryModal';
import { IdentifierAssignModal } from './IdentifierAssignModal';
import { IdentifierCard } from './IdentifierCard';
import { IdentifierPlatformPickerView } from './IdentifierPlatformPickerView';
import { IdentifiersScreenSkeleton } from '../../../../components/skeletons/Identifiers';

interface IdentifiersScreenProps {
  employees: DelegateWithStatus[];
  onRefreshEmployees: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onScroll?: (event: any) => void;
}

const PLATFORM_PAGE_TITLES: Record<'ninja' | 'keeta' | 'hungerstation', string> = {
  ninja: 'معرفات نينجا',
  keeta: 'معرفات كيتا',
  hungerstation: 'معرفات هنقرستيشن',
};

const PLATFORM_SHORT_LABELS: Record<'ninja' | 'keeta' | 'hungerstation', string> = {
  ninja: 'نينجا',
  keeta: 'كيتا',
  hungerstation: 'هنقرستيشن',
};

const FILTER_LABELS: Record<IdentifierStatusFilter, string> = {
  ALL_ACTIVE: 'كل النشطة',
  WORKING_NOW: 'شغال الآن',
  AVAILABLE_NOT_WORKING: 'متاح (مش شغال)',
  UNLINKED: 'فاضي',
  PRIMARY: 'الرئيسية',
  SUSPENDED: 'موقوف / مقيّد',
};

let cachedIdentifiersList: IdentifierPerformance[] = [];

export const IdentifiersScreen: React.FC<IdentifiersScreenProps> = React.memo(({
  employees,
  onRefreshEmployees,
  colors,
  isDarkMode,
  isRTL,
  onScroll,
}) => {
  const [identifiers, setIdentifiers] = useState<IdentifierPerformance[]>(cachedIdentifiersList);
  const [loadingInitial, setLoadingInitial] = useState<boolean>(cachedIdentifiersList.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<'ninja' | 'keeta' | 'hungerstation' | null>(null);
  const [statusFilter, setStatusFilter] = useState<IdentifierStatusFilter>('ALL_ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<EnrichedIdentifier | null>(null);
  const [assignTarget, setAssignTarget] = useState<EnrichedIdentifier | null>(null);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);

  const loadIdentifiers = useCallback(async (isPull = false) => {
    try {
      if (isPull) setRefreshing(true);
      const list = await targetApi.listIdentifiers();
      if (Array.isArray(list)) {
        cachedIdentifiersList = list;
        setIdentifiers(list);
      }
    } catch {
      // keep cached
    } finally {
      setLoadingInitial(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadIdentifiers(false);
  }, [loadIdentifiers]);

  useEffect(() => {
    const title = selectedPlatform ? PLATFORM_PAGE_TITLES[selectedPlatform] : null;
    DeviceEventEmitter.emit('AAMS_IDENTIFIERS_SUBPAGE', title);
    return () => {
      DeviceEventEmitter.emit('AAMS_IDENTIFIERS_SUBPAGE', null);
    };
  }, [selectedPlatform]);

  useEffect(() => {
    const searchSub = DeviceEventEmitter.addListener('AAMS_OPEN_SUPERVISOR_SEARCH', (tab: string) => {
      if (tab === 'identifiers') setSearchModalOpen(true);
    });
    const filterSub = DeviceEventEmitter.addListener('AAMS_OPEN_IDENTIFIERS_FILTER', () => {
      setFilterModalOpen(true);
    });
    const closeSub = DeviceEventEmitter.addListener('AAMS_CLOSE_IDENTIFIERS_SUBPAGE', () => {
      setSelectedPlatform(null);
      setSearchQuery('');
    });
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedPlatform) {
        setSelectedPlatform(null);
        setSearchQuery('');
        return true;
      }
      return false;
    });
    return () => {
      searchSub.remove();
      filterSub.remove();
      closeSub.remove();
      backSub.remove();
    };
  }, [selectedPlatform]);

  const enriched = useMemo(
    () => buildEnrichedIdentifiers(identifiers, employees),
    [identifiers, employees]
  );

  const ninjaCounts = useMemo(() => computeIdentifierCounts(enriched, 'ninja'), [enriched]);
  const keetaCounts = useMemo(() => computeIdentifierCounts(enriched, 'keeta'), [enriched]);
  const hungerCounts = useMemo(() => computeIdentifierCounts(enriched, 'hungerstation'), [enriched]);

  const activePlatform = selectedPlatform || 'ALL';
  const counts = useMemo(
    () => computeIdentifierCounts(enriched, activePlatform),
    [enriched, activePlatform]
  );

  const filtered = useMemo(
    () => filterEnrichedIdentifiers(enriched, activePlatform, statusFilter, searchQuery),
    [enriched, activePlatform, statusFilter, searchQuery]
  );

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';

  const handleRefreshAll = () => {
    onRefreshEmployees();
    loadIdentifiers(true);
  };

  const handleQuickUnlink = useCallback(async (item: EnrichedIdentifier) => {
    const key = item.id || item.code || item.name;
    if (unlinkingId) return;
    setUnlinkingId(key);
    try {
      await targetApi.linkIdentifierEmployee(key, null);
      await loadIdentifiers(false);
      onRefreshEmployees();
    } catch {
      // ignore transient error
    } finally {
      setUnlinkingId(null);
    }
  }, [unlinkingId, loadIdentifiers, onRefreshEmployees]);

  const renderCard = ({ item }: { item: EnrichedIdentifier }) => (
    <IdentifierCard
      item={item}
      selectedPlatform={selectedPlatform}
      unlinking={unlinkingId === (item.id || item.code || item.name)}
      colors={colors}
      isDarkMode={isDarkMode}
      isRTL={isRTL}
      onPressHistory={setHistoryTarget}
      onPressAssign={setAssignTarget}
      onPressQuickUnlink={handleQuickUnlink}
    />
  );

  // Initial load skeleton (exact 1:1 dimensions)
  if (loadingInitial && identifiers.length === 0) {
    return (
      <IdentifiersScreenSkeleton
        mode={selectedPlatform || searchQuery.trim() ? 'list' : 'platforms'}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />
    );
  }

  const showPlatformPicker = !selectedPlatform && !searchQuery.trim();

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <SupervisorSearchModal
        visible={searchModalOpen}
        title="بحث في المعرفات"
        placeholder="ابحث باسم المعرف، الرقم، أو اسم المندوب..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        onClose={() => setSearchModalOpen(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />

      {!showPlatformPicker && (
        <ActiveSearchChip
          query={searchQuery}
          onClear={() => setSearchQuery('')}
          onPress={() => setSearchModalOpen(true)}
          colors={colors}
          isRTL={isRTL}
        />
      )}

      <IdentifierFilterModal
        visible={filterModalOpen}
        activeFilter={statusFilter}
        counts={counts}
        onSelectFilter={setStatusFilter}
        onClose={() => setFilterModalOpen(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />

      <IdentifierHistoryModal
        item={historyTarget}
        onClose={() => setHistoryTarget(null)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />

      <IdentifierAssignModal
        item={assignTarget}
        employees={employees}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onClose={() => setAssignTarget(null)}
        onSuccess={() => {
          loadIdentifiers(false);
          onRefreshEmployees();
        }}
      />

      {showPlatformPicker ? (
        <IdentifierPlatformPickerView
          ninjaCounts={ninjaCounts}
          keetaCounts={keetaCounts}
          hungerCounts={hungerCounts}
          onSelectPlatform={(pk) => {
            setSelectedPlatform(pk);
            setStatusFilter('ALL_ACTIVE');
          }}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      ) : (
        <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderCard}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 84, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={6}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefreshAll}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={76}
          />
        }
        ListHeaderComponent={
          selectedPlatform ? (
            <View
              style={{
                flexDirection: rowDir,
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 7 }}>
                <Image
                  source={PLATFORM_LOGOS[selectedPlatform]}
                  style={{ width: 22, height: 22, borderRadius: 6 }}
                  resizeMode="contain"
                />
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textSecondary }}>
                  {filtered.length} معرف
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => setFilterModalOpen(true)}
                style={{
                  flexDirection: rowDir,
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: colors.primary + '14',
                  borderWidth: 1,
                  borderColor: colors.primary + '35',
                  borderRadius: 11,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}
              >
                <Ionicons name="options-outline" size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                  {FILTER_LABELS[statusFilter]}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyStateView
            title="لا توجد معرفات في هذا القسم"
            subtitle="جرّب تغيير الفلتر أو البحث باسم آخر"
            colors={colors}
          />
        }
      />
      )}
    </View>
  );
});
