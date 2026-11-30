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

  const renderCard = ({ item }: { item: EnrichedIdentifier }) => {
    const ownerImg = formatImageUrl(item.imageUrl);
    const platColor = item.platformKey === 'ninja' ? '#10b981' : '#ea580c';

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => setHistoryTarget(item)}
        style={{
          backgroundColor: colors.card,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: item.isWorkingNow
            ? '#16a34a45'
            : item.isSuspended
            ? '#ef444435'
            : colors.border,
          padding: 12,
          marginBottom: 9,
          gap: 9,
        }}
      >
        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 11 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              overflow: 'hidden',
              backgroundColor: `${platColor}16`,
              borderWidth: 1.5,
              borderColor: item.isWorkingNow ? '#16a34a' : `${platColor}45`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {ownerImg ? (
              <Image source={{ uri: ownerImg }} style={{ width: 44, height: 44 }} resizeMode="cover" />
            ) : (
              <Ionicons name="person" size={20} color={platColor} />
            )}
          </View>

          <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start', gap: 4 }}>
            <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 14, fontWeight: '800', color: colors.textPrimary, textAlign: alignTxt }} numberOfLines={1}>
                {item.name}
              </Text>
              {!selectedPlatform && (
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 8, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.07)' : '#f4f4f5', borderWidth: 1, borderColor: colors.border }}>
                  <Image source={PLATFORM_LOGOS[item.platformKey]} style={{ width: 14, height: 14, borderRadius: 4 }} resizeMode="contain" />
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.textPrimary }}>
                    {PLATFORM_SHORT_LABELS[item.platformKey]}
                  </Text>
                </View>
              )}
            </View>

            <View style={{ flexDirection: rowDir, flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {!!item.code && (
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>#{item.code}</Text>
              )}

              {item.isPrimary && !item.isSuspended && (
                <View style={{ paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 6, backgroundColor: '#16a34a1a' }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#16a34a' }}>رئيسية</Text>
                </View>
              )}

              {item.isWorkingNow ? (
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 6, backgroundColor: '#16a34a1e' }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#16a34a' }} />
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#16a34a' }}>شغال الآن</Text>
                </View>
              ) : item.isSuspended ? (
                <View style={{ paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 6, backgroundColor: '#ef44441a' }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#ef4444' }}>{item.platformKey === 'keeta' ? 'مقيّد' : 'موقوف'}</Text>
                </View>
              ) : (
                <View style={{ paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 6, backgroundColor: '#0284c718' }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#0284c7' }}>مش شغال</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8fafc', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, gap: 4 }}>
          {item.linkedEmployeeName ? (
            <>
              <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6, flex: 1 }}>
                  <Ionicons name="person-outline" size={14} color={colors.primary} />
                  <Text
                    style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary, flex: 1, textAlign: alignTxt }}
                    numberOfLines={1}
                  >
                    {item.linkedEmployeeName}
                  </Text>
                </View>
                {!!item.linkedEmployee?.key_number && (
                  <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 6, backgroundColor: '#f59e0b18' }}>
                    <Ionicons name="key" size={10.5} color="#d97706" />
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#d97706' }}>
                      {item.linkedEmployee.key_number}
                    </Text>
                  </View>
                )}
              </View>
              <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 4, flex: 1 }}>
                  <Ionicons name="time-outline" size={12.5} color={colors.textSecondary} />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }} numberOfLines={1}>
                    {item.currentAssignedAt ? `استلمه: ${formatArabicDayHour(item.currentAssignedAt)}` : 'اضغط لعرض السجل'}
                  </Text>
                </View>
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={(e) => { e.stopPropagation(); setAssignTarget(item); }}
                    style={{ flexDirection: rowDir, alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, backgroundColor: '#ef444418' }}
                  >
                    <Ionicons name="swap-horizontal-outline" size={11.5} color="#ef4444" />
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#ef4444' }}>تغيير / فك</Text>
                  </TouchableOpacity>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.primary }}>السجل ›</Text>
                </View>
              </View>
            </>
          ) : (
            <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: item.isSuspended ? '#ef4444' : '#d97706', flex: 1 }} numberOfLines={1}>
                {item.isSuspended ? 'حساب موقوف غير مستخدم' : 'فاضي — متاح للتسليم'}
              </Text>
              <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                {!item.isSuspended && (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={(e) => { e.stopPropagation(); setAssignTarget(item); }}
                    style={{ flexDirection: rowDir, alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, backgroundColor: '#16a34a1a' }}
                  >
                    <Ionicons name="link-outline" size={11.5} color="#16a34a" />
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#16a34a' }}>ربط بمندوب</Text>
                  </TouchableOpacity>
                )}
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.primary }}>السجل ›</Text>
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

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
