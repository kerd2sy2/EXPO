import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { ThemeColors, WorkSession, PreviewPhotoData } from '../../../../types/delegate';
import {
  PendingAdvanceRequest,
  PendingMaintenanceRequest,
  DelegateWithStatus,
  supervisorApi,
} from '../../services/supervisorApi';
import { targetApi } from '../../../../services/core/targetApi';
import { IdentifierPerformance } from '../../../../types/target';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { approvalsCardStyles as styles } from './approvalsCardStyles';
import {
  buildFilteredIdentifiers,
  combineDateTimeIso,
  toDateStr,
  toTimeStr,
} from './approvalsHelpers';
import { ApprovalSessionCard } from './ApprovalSessionCard';
import { ApprovalEditModal } from './ApprovalEditModal';

interface ApprovalsScreenProps {
  pendingSessions: WorkSession[];
  pendingAdvances: PendingAdvanceRequest[];
  pendingMaintenance: PendingMaintenanceRequest[];
  employees?: DelegateWithStatus[];
  loading: boolean;
  onRefresh: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  targetSessionId?: string | null;
  targetEmployeeId?: string | null;
  onClearTargetSession?: () => void;
  onSessionApproved?: (sessionId: string) => void;
  onAdvanceDecision?: (advanceId: string) => void;
  onMaintenanceDecision?: (maintenanceId: string) => void;
  onScroll?: (event: any) => void;
}

export const ApprovalsScreen: React.FC<ApprovalsScreenProps> = React.memo(({
  pendingSessions,
  pendingAdvances: _pendingAdvances,
  pendingMaintenance: _pendingMaintenance,
  employees = [],
  loading,
  onRefresh,
  colors,
  isDarkMode,
  isRTL,
  onPreviewPhoto,
  targetSessionId,
  targetEmployeeId,
  onClearTargetSession,
  onSessionApproved,
  onAdvanceDecision: _onAdvanceDecision,
  onMaintenanceDecision: _onMaintenanceDecision,
  onScroll,
}) => {
  // Keep the device screen awake while the supervisor is on approvals screen / reviewing shifts
  useKeepAwake();

  const [approvedSessionIds, setApprovedSessionIds] = useState<Set<string>>(new Set());
  const [editedOverrides, setEditedOverrides] = useState<Record<string, Partial<WorkSession>>>({});

  // Active review modal state
  const [selectedSession, setSelectedSession] = useState<WorkSession | null>(null);
  const [editedOrders, setEditedOrders] = useState('');
  const [editedFuel, setEditedFuel] = useState('');
  const [editedStartKm, setEditedStartKm] = useState('');
  const [editedEndKm, setEditedEndKm] = useState('');
  const [editedStartDate, setEditedStartDate] = useState('');
  const [editedStartTime, setEditedStartTime] = useState('');
  const [editedEndDate, setEditedEndDate] = useState('');
  const [editedEndTime, setEditedEndTime] = useState('');
  const [editedAppId, setEditedAppId] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string | null>(null);
  const [datePickerTarget, setDatePickerTarget] = useState<'START' | 'END' | null>(null);

  // Identifier Picker State inside Modal
  const [allIdentifiers, setAllIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [loadingIdentifiers, setLoadingIdentifiers] = useState(false);
  const [isIdentifierPickerOpen, setIsIdentifierPickerOpen] = useState(false);
  const [identifierSearchText, setIdentifierSearchText] = useState('');
  const [identifierAppFilter, setIdentifierAppFilter] = useState('ALL');
  const [manualIdInput, setManualIdInput] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchIds = async () => {
      try {
        setLoadingIdentifiers(true);
        const list = await targetApi.listIdentifiers();
        if (isMounted && Array.isArray(list)) {
          setAllIdentifiers(list);
        }
      } catch (err) {
        console.warn('[ApprovalsScreen] failed to load identifiers:', err);
      } finally {
        if (isMounted) setLoadingIdentifiers(false);
      }
    };
    fetchIds();
    return () => {
      isMounted = false;
    };
  }, []);

  const employeeMap = useMemo(() => {
    const map = new Map<string, DelegateWithStatus>();
    employees.forEach((e) => {
      if (e.id) map.set(String(e.id), e);
    });
    return map;
  }, [employees]);

  const filteredIdentifiers = useMemo(
    () =>
      buildFilteredIdentifiers(
        allIdentifiers,
        employees,
        identifierAppFilter,
        identifierSearchText
      ),
    [allIdentifiers, employees, identifierAppFilter, identifierSearchText]
  );

  const sortedCompletedPendingSessions = useMemo(() => {
    const resolveKeyNum = (s: WorkSession): number => {
      const empRecord = employeeMap.get(String(s.employee_id));
      const raw = String(
        (s as any).key_number ||
          (s.employee as any)?.key_number ||
          empRecord?.key_number ||
          ''
      );
      const digits = toEnglishDigits(raw).replace(/[^0-9]/g, '');
      return digits ? parseInt(digits, 10) : Number.MAX_SAFE_INTEGER;
    };

    return pendingSessions
      .filter((s) => !approvedSessionIds.has(s.id))
      .filter((s) => (s.status === 'COMPLETED' || (s.status as string) !== 'ACTIVE') && Boolean(s.end_time))
      .sort((a, b) => {
        const keyA = resolveKeyNum(a);
        const keyB = resolveKeyNum(b);
        if (keyA !== keyB) return keyA - keyB;
        const tB = new Date(b.end_time || b.start_time || 0).getTime();
        const tA = new Date(a.end_time || a.start_time || 0).getTime();
        return tB - tA;
      });
  }, [pendingSessions, approvedSessionIds, employeeMap]);

  useEffect(() => {
    if (targetEmployeeId) {
      setSelectedEmployeeFilter(String(targetEmployeeId));
    } else if (targetSessionId) {
      const match = pendingSessions.find((s) => String(s.id) === String(targetSessionId));
      if (match && match.employee_id) {
        setSelectedEmployeeFilter(String(match.employee_id));
      }
    }
  }, [targetSessionId, targetEmployeeId, pendingSessions]);

  const displaySessions = useMemo(() => {
    const base = !selectedEmployeeFilter
      ? sortedCompletedPendingSessions
      : sortedCompletedPendingSessions.filter(
          (s) => String(s.employee_id) === String(selectedEmployeeFilter)
        );
    return base.map((s) => (editedOverrides[s.id] ? { ...s, ...editedOverrides[s.id] } : s));
  }, [sortedCompletedPendingSessions, selectedEmployeeFilter, editedOverrides]);

  const openSessionModal = (session: WorkSession) => {
    const empRecord = employeeMap.get(String(session.employee_id));
    const currentAppId =
      (session as any).application_id ||
      (session.employee as any)?.application_id ||
      empRecord?.application_id ||
      '';

    setSelectedSession(session);
    setEditedOrders(String(session.orders_count ?? 0));
    setEditedFuel(String(session.fuel_cost ?? 0));
    setEditedStartKm(String(session.start_km ?? 0));
    setEditedEndKm(String(session.end_km ?? 0));
    setEditedStartDate(toDateStr(session.start_time));
    setEditedStartTime(toTimeStr(session.start_time));
    setEditedEndDate(toDateStr(session.end_time || session.start_time));
    setEditedEndTime(toTimeStr(session.end_time || session.start_time));
    setEditedAppId(String(currentAppId));
    setReviewNotes(session.review_notes || '');
    setIsIdentifierPickerOpen(false);
    setIdentifierSearchText('');
    setManualIdInput('');
  };

  const handleConfirmSession = async () => {
    if (!selectedSession || submitting) return;
    const startVal = Number(toEnglishDigits(editedStartKm)) || 0;
    const endVal = Number(toEnglishDigits(editedEndKm)) || 0;
    if (endVal > 0 && endVal < startVal) {
      showBottomAlert({ type: 'warning', title: 'تنبيه قراءة العداد', message: 'كيلو النهاية لا يمكن أن يكون أقل من كيلو البداية.', autoCloseMs: 2500 });
      return;
    }
    const sessionId = selectedSession.id;
    const ordersVal = Number(toEnglishDigits(editedOrders)) || 0;
    const fuelVal = Number(toEnglishDigits(editedFuel)) || 0;
    const startIso = combineDateTimeIso(editedStartDate, editedStartTime);
    const endIso = combineDateTimeIso(editedEndDate, editedEndTime);
    const appIdVal = editedAppId.trim();
    const notesVal = reviewNotes.trim();
    try {
      setSubmitting(true);
      await supervisorApi.reviewSession({
        sessionId, isReviewed: false, ordersCount: ordersVal, fuelCost: fuelVal,
        startKm: startVal, endKm: endVal, startTime: startIso, endTime: endIso,
        applicationId: appIdVal, reviewNotes: notesVal,
      });
      setEditedOverrides((prev) => ({
        ...prev,
        [sessionId]: {
          orders_count: ordersVal, fuel_cost: fuelVal, start_km: startVal, end_km: endVal,
          distance: endVal >= startVal ? endVal - startVal : selectedSession.distance,
          ...(startIso ? { start_time: startIso } : {}), ...(endIso ? { end_time: endIso } : {}),
          ...(appIdVal ? { application_id: appIdVal } : {}), review_notes: notesVal,
        } as Partial<WorkSession>,
      }));
      setSelectedSession(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showBottomAlert({ type: 'success', title: 'تم حفظ التعديل', message: 'تم حفظ تعديلات بيانات الشفت بنجاح (بانتظار الاعتماد).', autoCloseMs: 2000 });
      onRefresh();
    } catch (e: any) {
      showBottomAlert({ type: 'error', title: 'فشل حفظ التعديل', message: e?.response?.data?.error || e?.message || 'تعذر حفظ تعديلات الشفت.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickApproveSession = (session: WorkSession) => {
    setApprovedSessionIds((prev) => new Set(prev).add(session.id));
    onSessionApproved?.(session.id);

    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {}

    showBottomAlert({
      type: 'success',
      title: 'تم الاعتماد بنجاح',
      message: `تم اعتماد وردية المندوب (${session.employee_name || 'المندوب'}) فوراً.`,
      autoCloseMs: 2000,
    });

    supervisorApi.reviewSession({
      sessionId: session.id,
      isReviewed: true,
      ordersCount: Number(session.orders_count ?? 0),
      fuelCost: Number(session.fuel_cost ?? 0),
      startKm: Number(session.start_km ?? 0),
      endKm: Number(session.end_km ?? 0),
      reviewNotes: 'اعتماد سريع من المشرف',
    }).catch((e: any) => {
      console.warn('[handleQuickApproveSession] background review notice:', e);
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: 84 },
          displaySessions.length === 0 && { flexGrow: 1, justifyContent: 'center' },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={76}
          />
        }
      >
        {Boolean(selectedEmployeeFilter) && (
          <View
            style={[
              styles.filterBanner,
              {
                backgroundColor: colors.primary + '14',
                borderColor: colors.primary + '35',
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="person-circle" size={20} color={colors.primary} />
                <Text style={[styles.filterTitle, { color: colors.textPrimary }]}>
                  ورديات المندوب: {employeeMap.get(String(selectedEmployeeFilter))?.name || displaySessions[0]?.employee_name || 'المندوب'}
                </Text>
              </View>
              <Text style={[styles.filterSubtitle, { color: colors.textSecondary }]}>
                تم التصفية تلقائياً من الإشعار • عدد الورديات ({displaySessions.length})
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.clearFilterBtn,
                {
                  backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
                  borderColor: colors.border,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
              onPress={() => {
                setSelectedEmployeeFilter(null);
                onClearTargetSession?.();
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="close-circle-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.clearFilterText, { color: colors.textPrimary }]}>
                عرض الكل
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <ModuleErrorBoundary moduleName="قائمة اعتماد الورديات" colors={colors} onReset={onRefresh}>
          {displaySessions.length === 0 ? (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 24,
                paddingBottom: 16,
              }}
            >
              <LottieView
                source={require('../../../../../assets/animations/lottie/empty_invoices.lottie')}
                autoPlay
                loop
                style={{ width: 200, height: 200 }}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.emptyTitle,
                  { color: colors.textPrimary, textAlign: 'center', marginTop: 8 },
                ]}
              >
                لا يوجد طلبات الآن
              </Text>
              <Text
                style={[
                  styles.emptySub,
                  { color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
                ]}
              >
                {selectedEmployeeFilter
                  ? 'لا توجد شفتات منتهية لهذا المندوب حالياً'
                  : 'تم اعتماد جميع الورديات المنتهية'}
              </Text>
            </View>
          ) : (
            displaySessions.map((session) => (
              <ModuleErrorBoundary
                key={session.id}
                moduleName={`بطاقة وردية ${session.employee_name || 'المندوب'}`}
                colors={colors}
              >
                <ApprovalSessionCard
                  session={session}
                  empRecord={employeeMap.get(String(session.employee_id))}
                  colors={colors}
                  isDarkMode={isDarkMode}
                  isRTL={isRTL}
                  onPreviewPhoto={onPreviewPhoto}
                  onQuickApprove={handleQuickApproveSession}
                  onOpenEdit={openSessionModal}
                />
              </ModuleErrorBoundary>
            ))
          )}
        </ModuleErrorBoundary>
      </ScrollView>

      <ModuleErrorBoundary
        moduleName="نافذة تعديل واعتماد الوردية"
        colors={colors}
        onReset={() => setSelectedSession(null)}
      >
        <ApprovalEditModal
          selectedSession={selectedSession}
          employeeMap={employeeMap}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          editedStartDate={editedStartDate}
          editedStartTime={editedStartTime}
          editedStartKm={editedStartKm}
          editedEndDate={editedEndDate}
          editedEndTime={editedEndTime}
          editedEndKm={editedEndKm}
          editedOrders={editedOrders}
          editedFuel={editedFuel}
          editedAppId={editedAppId}
          reviewNotes={reviewNotes}
          submitting={submitting}
          datePickerTarget={datePickerTarget}
          isIdentifierPickerOpen={isIdentifierPickerOpen}
          loadingIdentifiers={loadingIdentifiers}
          filteredIdentifiers={filteredIdentifiers}
          identifierAppFilter={identifierAppFilter}
          identifierSearchText={identifierSearchText}
          manualIdInput={manualIdInput}
          onChangeStartTime={setEditedStartTime}
          onChangeStartKm={setEditedStartKm}
          onChangeEndTime={setEditedEndTime}
          onChangeEndKm={setEditedEndKm}
          onChangeOrders={setEditedOrders}
          onChangeFuel={setEditedFuel}
          onChangeAppId={setEditedAppId}
          onChangeReviewNotes={setReviewNotes}
          onOpenDatePicker={setDatePickerTarget}
          onSelectDate={(dateStr) => {
            if (datePickerTarget === 'START') {
              setEditedStartDate(dateStr);
            } else if (datePickerTarget === 'END') {
              setEditedEndDate(dateStr);
            }
            setDatePickerTarget(null);
          }}
          onCloseDatePicker={() => setDatePickerTarget(null)}
          onOpenIdentifierPicker={() => {
            setIdentifierSearchText('');
            setManualIdInput(editedAppId || '');
            setIsIdentifierPickerOpen(true);
          }}
          onCloseIdentifierPicker={() => setIsIdentifierPickerOpen(false)}
          onChangeAppFilter={setIdentifierAppFilter}
          onChangeSearchText={setIdentifierSearchText}
          onChangeManualInput={setManualIdInput}
          onConfirmSession={handleConfirmSession}
          onClose={() => setSelectedSession(null)}
        />
      </ModuleErrorBoundary>
    </View>
  );
});
