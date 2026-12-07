import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { VehicleItem } from '../../../../services/shift/operations';
import { EmployeeIdentifierPickerOverlay } from '../../modals/edit-employee/IdentifierPickerOverlay';
import { QuickShiftEmployeeList } from './QuickShiftEmployeeList';
import { QuickShiftBikeAndAppsCard } from './QuickShiftBikeAndAppsCard';
import { QuickShiftMetricsCards } from './QuickShiftMetricsCards';
import { QuickShiftSwapCard } from './QuickShiftSwapCard';
import { quickShiftStyles as s } from './quickShiftStyles';
import { useQuickShiftState } from './useQuickShiftState';
import { useQuickShiftActions } from './useQuickShiftActions';
import { useKeyboardHeight } from '../../../../hooks/app/useKeyboardHeight';

interface QuickShiftScreenProps {
  delegates: DelegateWithStatus[];
  workingDelegates: DelegateWithStatus[];
  vehicles: VehicleItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onCompleted: () => void;
  onScroll?: (event: any) => void;
}

export const QuickShiftScreen: React.FC<QuickShiftScreenProps> = ({
  delegates,
  workingDelegates,
  vehicles,
  colors,
  isDarkMode,
  isRTL,
  onCompleted,
  onScroll,
}) => {
  const state = useQuickShiftState({ delegates, workingDelegates, vehicles });
  const { handlePickDelegate, handleSelectVehicle, toggleApp, handleSelectIdentifier, handleSubmit } =
    useQuickShiftActions({ state, vehicles, onCompleted });

  const keyboardHeight = useKeyboardHeight(true, true);
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const isEndMode = Boolean(state.selected?.is_working);

  return (
    <KeyboardAvoidingView
      style={[s.root, { backgroundColor: 'transparent', paddingTop: 76 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {!state.selected ? (
        <QuickShiftEmployeeList
          delegates={state.filteredDelegates}
          workingMap={state.workingMap}
          search={state.search}
          onChangeSearch={state.setSearch}
          onSelect={handlePickDelegate}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      ) : (
        <ScrollView
          contentContainerStyle={[
            s.formScroll,
            keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 36 } : undefined,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          <View style={[s.empRow, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}>
            <View style={[s.empAvatar, { backgroundColor: isEndMode ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)' }]}>
              <Ionicons name="person" size={20} color={isEndMode ? '#ef4444' : '#10b981'} />
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[s.empName, { color: colors.textPrimary }]} numberOfLines={1}>
                {state.selected.name}
              </Text>
              <Text style={[s.empMeta, { color: colors.textSecondary }]}>
                {isEndMode ? 'يعمل الآن — إنهاء الشفت' : 'متاح — بدء شفت جديد'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => state.setSelected(null)} style={s.actionChip} activeOpacity={0.78}>
              <Ionicons name="people-outline" size={14} color={colors.primary} />
              <Text style={[s.actionChipText, { color: colors.primary }]}>تغيير المندوب</Text>
            </TouchableOpacity>
          </View>

          {!isEndMode && (
            <QuickShiftBikeAndAppsCard
              bikeNum={state.bikeNum}
              bikePickerOpen={state.bikePickerOpen}
              onToggleBikePicker={() => state.setBikePickerOpen((p) => !p)}
              bikeSearch={state.bikeSearch}
              onChangeBikeSearch={state.setBikeSearch}
              filteredVehicles={state.filteredVehicles}
              onSelectVehicle={handleSelectVehicle}
              selectedApps={state.selectedApps}
              identifierByKey={state.identifierByKey}
              onToggleApp={toggleApp}
              onOpenIdentifierPicker={(key) => {
                state.setIdSearch('');
                state.setManualId('');
                state.setIdPickerApp(key);
              }}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
            />
          )}

          {isEndMode && (
            <View style={{ flexDirection: rowDir, gap: 8 }}>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => state.setWorkingAction('end')}
                style={[
                  s.actionChip,
                  {
                    flex: 1,
                    justifyContent: 'center',
                    paddingVertical: 10,
                    borderWidth: 1,
                    borderColor: state.workingAction === 'end' ? '#ef4444' : colors.border,
                    backgroundColor: state.workingAction === 'end' ? 'rgba(239,68,68,0.12)' : colors.card,
                  },
                ]}
              >
                <Text style={[s.actionChipText, { color: state.workingAction === 'end' ? '#ef4444' : colors.textSecondary }]}>
                  إنهاء الشفت
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => state.setWorkingAction('swap')}
                style={[
                  s.actionChip,
                  {
                    flex: 1,
                    justifyContent: 'center',
                    paddingVertical: 10,
                    borderWidth: 1,
                    borderColor: state.workingAction === 'swap' ? colors.primary : colors.border,
                    backgroundColor: state.workingAction === 'swap' ? colors.primary + '16' : colors.card,
                  },
                ]}
              >
                <Text style={[s.actionChipText, { color: state.workingAction === 'swap' ? colors.primary : colors.textSecondary }]}>
                  تغيير الدباب
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {isEndMode && state.workingAction === 'swap' ? (
            <QuickShiftSwapCard
              delegate={state.selected}
              vehicles={vehicles}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              onSwapped={() => {
                state.setSelected(null);
                onCompleted();
              }}
            />
          ) : (
            <>
              <QuickShiftMetricsCards
                isEndMode={isEndMode}
                kmValue={state.kmValue}
                onChangeKm={state.setKmValue}
                loadingKm={state.loadingKm}
                lastKnownKm={state.lastKnownKm}
                startKm={state.selected.start_km}
                ordersValue={state.ordersValue}
                onChangeOrders={state.setOrdersValue}
                fuelValue={state.fuelValue}
                onChangeFuel={state.setFuelValue}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
              />

              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: isEndMode ? '#ef4444' : '#10b981' }]}
                onPress={handleSubmit}
                disabled={state.submitting}
                activeOpacity={0.85}
              >
                {state.submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={s.submitText}>{isEndMode ? 'تأكيد إنهاء الشفت' : 'تأكيد بدء الشفت'}</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}

      <EmployeeIdentifierPickerOverlay
        visible={Boolean(state.idPickerApp)}
        loadingIdentifiers={state.loadingIds}
        filteredIdentifiers={state.pickerFilteredIds}
        applicationId={state.selectedApps.find((a) => a.appKey === state.idPickerApp)?.code || ''}
        modalAppFilter={state.idPickerApp || 'keeta'}
        identifierSearchText={state.idSearch}
        manualIdInput={state.manualId}
        onChangeAppFilter={() => {}}
        onChangeSearch={state.setIdSearch}
        onChangeManual={state.setManualId}
        onSelectIdentifier={handleSelectIdentifier}
        onApplyManual={(code) => {
          if (state.idPickerApp && code.trim()) {
            state.setSelectedApps((prev) =>
              prev.map((a) => (a.appKey === state.idPickerApp ? { ...a, code: code.trim() } : a))
            );
          }
          state.setIdPickerApp(null);
        }}
        onClose={() => state.setIdPickerApp(null)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />
    </KeyboardAvoidingView>
  );
};
