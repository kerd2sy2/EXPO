import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Linking,
  ActivityIndicator,
  Platform,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { targetApi } from '../../../../services/core/targetApi';
import { IdentifierPerformance } from '../../../../types/target';
import { EditEmployeeModal } from '../../modals/edit-employee/EditEmployee';
import { parseAssignedAppsMap } from '../../modals/edit-employee/helpers';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import {
  SupervisorSearchModal,
  ActiveSearchChip,
} from '../../components/SupervisorSearchModal';
import {
  RoleFilter,
  extractKeySortValue,
  filterAndSortEmployees,
} from './employeesHelpers';
import { employeesStyles as styles } from './employeesStyles';
import { EmployeeCard } from './EmployeeCard';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';

export { extractKeySortValue };

interface EmployeesScreenProps {
  employees: DelegateWithStatus[];
  vehicles: VehicleItem[];
  loading: boolean;
  onRefresh: () => void;
  onEmployeeUpdated: (updatedEmp?: any) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onScroll?: (event: any) => void;
}

export const EmployeesScreen: React.FC<EmployeesScreenProps> = React.memo(({
  employees,
  vehicles,
  loading,
  onRefresh,
  onEmployeeUpdated,
  colors,
  isDarkMode,
  isRTL,
  onScroll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_SUPERVISOR_SEARCH', (tab: string) => {
      if (tab === 'employees') setSearchModalOpen(true);
    });
    return () => sub.remove();
  }, []);
  const [roleFilter] = useState<RoleFilter>('ALL');
  const [selectedEmpForEdit, setSelectedEmpForEdit] = useState<DelegateWithStatus | null>(null);
  const [remoteResults, setRemoteResults] = useState<DelegateWithStatus[]>([]);
  const [identifiersList, setIdentifiersList] = useState<IdentifierPerformance[]>([]);

  useEffect(() => {
    targetApi
      .listIdentifiers()
      .then((list) => {
        if (Array.isArray(list)) setIdentifiersList(list);
      })
      .catch(() => {});
  }, []);

  const identifierMap = useMemo(() => {
    const map = new Map<string, { name: string; code: string; imageUrl?: string; appName?: string }>();
    identifiersList.forEach((it) => {
      const code = toEnglishDigits((it.code || '').trim());
      const name = (it.name || it.driver_name || '').trim();
      const entry = {
        name: name && !/^\d+$/.test(name) ? name : it.driver_name || name,
        code,
        imageUrl: it.image_url,
        appName: it.app_name,
      };
      if (code) map.set(code, entry);
      if (name) map.set(name.toLowerCase(), entry);
    });
    return map;
  }, [identifiersList]);

  useEffect(() => {
    const isEditing = Boolean(selectedEmpForEdit);
    DeviceEventEmitter.emit('AAMS_EDIT_EMPLOYEE_HEADER', isEditing);
    if (isEditing && onScroll) {
      onScroll({ nativeEvent: { contentOffset: { y: 0 } } });
    }
  }, [selectedEmpForEdit, onScroll]);

  useEffect(() => {
    const closeSub = DeviceEventEmitter.addListener('AAMS_CLOSE_EDIT_EMPLOYEE', () => {
      setSelectedEmpForEdit(null);
    });
    return () => {
      closeSub.remove();
      DeviceEventEmitter.emit('AAMS_EDIT_EMPLOYEE_HEADER', false);
    };
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || q.length < 2) {
      setRemoteResults([]);
      return;
    }

    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        const found = await supervisorApi.searchDelegates(q);
        if (isMounted) {
          setRemoteResults(found);
        }
      } catch (err) {
        console.warn('Search delegates error:', err);
      }
    }, 350);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const filteredEmployees = useMemo(
    () =>
      filterAndSortEmployees({
        employees,
        remoteResults,
        searchQuery,
        roleFilter,
      }),
    [employees, remoteResults, searchQuery, roleFilter]
  );

  const handleCall = useCallback((phone?: string) => {
    if (!phone) {
      showBottomAlert({
        type: 'warning',
        title: 'تنبيه',
        message: 'لا يوجد رقم جوال مسجل لهذا الموظف.',
      });
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      showBottomAlert({
        type: 'error',
        title: 'خطأ',
        message: 'تعذر فتح تطبيق الاتصال.',
      });
    });
  }, []);

  const handleWhatsApp = useCallback((phone?: string) => {
    if (!phone) {
      showBottomAlert({
        type: 'warning',
        title: 'تنبيه',
        message: 'لا يوجد رقم جوال مسجل لهذا الموظف.',
      });
      return;
    }
    const cleanPhone = toEnglishDigits(phone).replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('05')
      ? `966${cleanPhone.slice(1)}`
      : cleanPhone.startsWith('5')
      ? `966${cleanPhone}`
      : cleanPhone;

    Linking.openURL(`https://wa.me/${intlPhone}`).catch(() => {
      showBottomAlert({
        type: 'error',
        title: 'خطأ',
        message: 'تعذر فتح تطبيق واتساب.',
      });
    });
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <ActiveSearchChip
        query={searchQuery}
        onClear={() => setSearchQuery('')}
        onPress={() => setSearchModalOpen(true)}
        colors={colors}
        isRTL={isRTL}
      />
      <SupervisorSearchModal
        visible={searchModalOpen}
        title="بحث في الموظفين"
        placeholder="ابحث برقم المفتاح، الاسم، اللوحة، أو الهوية..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        onClose={() => setSearchModalOpen(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />

      <ModuleErrorBoundary moduleName="قائمة الموظفين" colors={colors} onReset={onRefresh}>
        {loading && employees.length === 0 ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
              جاري تحميل قائمة الموظفين...
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredEmployees}
            keyExtractor={(item) => String(item.id)}
            onScroll={onScroll}
            scrollEventThrottle={16}
            renderItem={({ item }) => {
              const assigned = parseAssignedAppsMap(
                (item as any).assigned_apps,
                item.application_type,
                item.application_id
              );
              const linkedList = Object.entries(assigned).map(([plat, code]) => {
                const clean = toEnglishDigits((code || '').trim());
                const found = identifierMap.get(clean) || identifierMap.get(clean.toLowerCase());
                return found
                  ? { ...found, appName: plat }
                  : { name: clean, code: clean, appName: plat };
              });
              return (
                <ModuleErrorBoundary moduleName={`بطاقة ${item.name || 'موظف'}`} colors={colors}>
                  <EmployeeCard
                    employee={item}
                    linkedIdentifiers={linkedList}
                    colors={colors}
                    isDarkMode={isDarkMode}
                    isRTL={isRTL}
                    onSelect={setSelectedEmpForEdit}
                    onCall={handleCall}
                    onWhatsApp={handleWhatsApp}
                  />
                </ModuleErrorBoundary>
              );
            }}
            contentContainerStyle={[styles.listContent, { paddingTop: 84 }]}
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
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
                title="لا يوجد موظفون مطابقون للبحث"
                subtitle="جرّب البحث باسم آخر أو رقم مفتاح مختلف"
                colors={colors}
              />
            }
          />
        )}
      </ModuleErrorBoundary>

      <ModuleErrorBoundary
        moduleName="نافذة تعديل بيانات المندوب"
        colors={colors}
        onReset={() => setSelectedEmpForEdit(null)}
      >
        <EditEmployeeModal
          visible={Boolean(selectedEmpForEdit)}
          employee={selectedEmpForEdit}
          vehicles={vehicles}
          allDelegates={employees}
          onClose={() => setSelectedEmpForEdit(null)}
          onSuccess={(updatedEmp) => {
            onEmployeeUpdated(updatedEmp);
          }}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onScroll={onScroll}
        />
      </ModuleErrorBoundary>
    </View>
  );
});
  
