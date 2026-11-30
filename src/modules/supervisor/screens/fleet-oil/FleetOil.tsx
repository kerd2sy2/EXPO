import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';
import * as Haptics from 'expo-haptics';
import { ThemeColors, TabType } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import {
  SupervisorSearchModal,
  ActiveSearchChip,
} from '../../components/SupervisorSearchModal';
import { fleetOilStyles as styles } from './fleetOilStyles';
import {
  buildDriverMaps,
  sortMotorcyclesByKey,
  filterMotorcycles,
} from './fleetOilHelpers';
import { FleetOilCard } from './FleetOilCard';
import { FleetOilEditModal } from './FleetOilEditModal';

export interface FleetOilScreenProps {
  vehicles: VehicleItem[];
  delegates: DelegateWithStatus[];
  colors: ThemeColors;
  isDarkMode?: boolean;
  isRTL?: boolean;
  loading?: boolean;
  onRefresh?: () => void;
  adminName?: string;
  onNavigateToTab?: (tab: TabType) => void;
  onVehicleDispensed?: (vehicleId: string, currentKm: number) => void;
  onScroll?: (event: any) => void;
}

export const FleetOilScreen: React.FC<FleetOilScreenProps> = ({
  vehicles,
  delegates,
  colors,
  isDarkMode = false,
  isRTL = true,
  loading = false,
  onRefresh,
  adminName = 'المشرف',
  onVehicleDispensed,
  onScroll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_SUPERVISOR_SEARCH', (tab: string) => {
      if (tab === 'fleet-oil') setSearchModalOpen(true);
    });
    return () => sub.remove();
  }, []);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleItem | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [dispensingVehicleId] = useState<string | null>(null);
  const [remoteSearchVehicles, setRemoteSearchVehicles] = useState<VehicleItem[]>([]);

  useEffect(() => {
    const digits = toEnglishDigits(searchQuery).replace(/\D/g, '');
    if (digits.length < 3) {
      setRemoteSearchVehicles([]);
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      operationsApi.searchVehiclesByPlate(digits).then((list) => {
        if (active) setRemoteSearchVehicles(list);
      });
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [searchQuery]);

  // Direct dispense handler with 0ms optimistic UI update
  const handleDirectDispense = useCallback(
    async (vehicle: VehicleItem, currKm: number) => {
      const plate = vehicle.plate_number || (vehicle as any).motorcycle_number || '';
      if (!plate) {
        showBottomAlert({
          type: 'warning',
          title: 'تنبيه',
          message: 'رقم اللوحة غير متوفر للدباب.',
        });
        return;
      }

      const kmToSave = currKm || Number(vehicle.current_km) || 0;

      // 1. Instant Optimistic State Update (0ms)
      onVehicleDispensed?.(vehicle.id, kmToSave);

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch {}

      showBottomAlert({
        type: 'success',
        title: 'تم الصرف بنجاح',
        message: `تم صرف جركن زيت وتسجيل غيار الزيت للدباب (${plate}) فوراً.`,
      });

      // 2. Background Dispatch with Offline Queue Resilience
      operationsApi
        .dispenseOil({
          motorcycleNumber: plate,
          currentKm: kmToSave,
          quantity: 1,
          notes: `صرف زيت مباشر بواسطة ${adminName}`,
        })
        .then(() => {
          onRefresh?.();
        })
        .catch((err: any) => {
          console.warn('[FleetOilScreen handleDirectDispense] background notice:', err);
        });
    },
    [adminName, onRefresh, onVehicleDispensed]
  );

  const { driverByPlate, driverByKey } = useMemo(() => buildDriverMaps(delegates), [delegates]);

  const motorcyclesList = useMemo(() => sortMotorcyclesByKey(vehicles), [vehicles]);

  const displayedVehicles = useMemo(() => {
    const localFiltered = filterMotorcycles(motorcyclesList, searchQuery, driverByPlate, driverByKey);
    if (remoteSearchVehicles.length === 0) return localFiltered;
    const seen = new Set(localFiltered.map((v) => v.id || v.plate_number.trim().toLowerCase()));
    const merged = [...localFiltered];
    for (const rv of remoteSearchVehicles) {
      const k = rv.id || rv.plate_number.trim().toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        merged.push(rv);
      }
    }
    return merged;
  }, [motorcyclesList, remoteSearchVehicles, searchQuery, driverByPlate, driverByKey]);

  const handleOpenEditModal = useCallback((vehicle: VehicleItem) => {
    setSelectedVehicle(vehicle);
    setShowEditModal(true);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      {/* Search Input Bar */}
      <ActiveSearchChip
        query={searchQuery}
        onClear={() => setSearchQuery('')}
        onPress={() => setSearchModalOpen(true)}
        colors={colors}
        isRTL={isRTL}
      />
      <SupervisorSearchModal
        visible={searchModalOpen}
        title="بحث في تغيير الزيت"
        placeholder="بحث برقم الدباب أو رقم المفتاح..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        onClose={() => setSearchModalOpen(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />

      {/* Motorcycles List */}
      <ModuleErrorBoundary moduleName="قائمة الدبابات وغيار الزيت" colors={colors} onReset={onRefresh}>
        <FlatList
          data={displayedVehicles}
          keyExtractor={(item, index) => item.id || String(index)}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <ModuleErrorBoundary moduleName={`كرت دباب ${item.plate_number || ''}`} colors={colors}>
              <FleetOilCard
                vehicle={item}
                driverByPlate={driverByPlate}
                driverByKey={driverByKey}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                isDispensing={dispensingVehicleId === item.id}
                onOpenEdit={handleOpenEditModal}
                onDirectDispense={handleDirectDispense}
              />
            </ModuleErrorBoundary>
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: 84 },
            displayedVehicles.length === 0 && styles.listContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={loading}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
                progressViewOffset={76}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyStateView
              variant="empty"
              title={searchQuery ? 'لا توجد نتائج مطابقة' : 'لا توجد دبابات مسجلة'}
              subtitle={
                searchQuery
                  ? 'تأكد من كتابة رقم اللوحة أو المفتاح بشكل صحيح'
                  : 'لم يتم العثور على دبابات في هذا الفرع'
              }
              colors={colors}
            />
          }
        />
      </ModuleErrorBoundary>

      {/* Edit Last Oil Change Modal */}
      <ModuleErrorBoundary
        moduleName="نافذة تعديل غيار الزيت"
        colors={colors}
        onReset={() => setShowEditModal(false)}
      >
        <FleetOilEditModal
          visible={showEditModal}
          vehicle={selectedVehicle}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onClose={() => setShowEditModal(false)}
          onSaved={onRefresh}
        />
      </ModuleErrorBoundary>
    </View>
  );
};
