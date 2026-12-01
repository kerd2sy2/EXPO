import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator,
  BackHandler, Image, Keyboard, KeyboardEvent, Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, WorkSession } from '../../../types/delegate';
import { DelegateWithStatus, supervisorApi } from '../services/supervisorApi';
import { apiRequest } from '../../../services/api/apiClientCore';
import { formatImageUrl } from '../../../services/api';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { DatePickerBottomSheet } from '../../../components/modals/common/DatePicker';
import { showBottomAlert } from '../../../components/modals/common/ActionAlert';
import { getAppDisplayMeta, MultiAppKey, normalizeAppKey, parseAssignedApps, parseSessionAppOrders } from '../../../utils/assignedAppsHelper';
import { combineDateTimeIso, toDateStr, toTimeStr } from '../screens/approvals/approvalsHelpers';
import { SessionEditIdentifierPicker, SupervisorIdentOption } from './SessionEditIdentifierPicker';
import { SessionEditVehiclePicker, SessionEditVehicleCard } from './SessionEditVehiclePicker';
import { operationsApi, VehicleItem } from '../../../services/shift/operations';
import { SupervisorSessionEditSkeleton } from './SupervisorSessionEditSkeleton';
import { supervisorSessionEditStyles as styles } from './supervisorSessionEditStyles';

const KEETA_LOGO = require('../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../assets/images/platforms/HungerStation.png');

function getPlatformLogo(key: MultiAppKey) {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
}

interface EditableAppRow {
  rowId: string;
  appKey: MultiAppKey;
  appId: string;
  orders: string;
}

type PickerTarget =
  | { mode: 'replace'; rowId: string; appKey: MultiAppKey }
  | { mode: 'add' }
  | null;

interface SupervisorSessionEditPageProps {
  mode: 'approval' | 'review';
  session: WorkSession;
  empRecord?: DelegateWithStatus;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSaved: (patch: Partial<WorkSession>) => void;
  onClose: () => void;
}

export const SupervisorSessionEditPage: React.FC<SupervisorSessionEditPageProps> = ({
  mode,
  session,
  empRecord,
  colors,
  isDarkMode,
  isRTL,
  onSaved,
  onClose,
}) => {
  const empName = session.employee_name || session.employee?.name || empRecord?.name || 'مندوب';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';

  const initialRows = useMemo<EditableAppRow[]>(() => {
    const empSource = (session.employee as any) || (empRecord as any) || null;
    const assigned = parseAssignedApps(empSource);
    const idByApp = new Map<MultiAppKey, string>();
    assigned.forEach((a) => {
      if (a.app_id) idByApp.set(a.app_type, a.app_id);
    });

    const fallbackKey =
      assigned[0]?.app_type ||
      normalizeAppKey((session as any).application_type) ||
      normalizeAppKey(empRecord?.application_type) ||
      'keeta';

    const parsed = parseSessionAppOrders(session, fallbackKey);
    const hasExplicitJson = Boolean(String((session as any).app_orders_json || '').trim());

    if (hasExplicitJson && parsed.length > 0) {
      return parsed.map((it, idx) => {
        const k = normalizeAppKey(it.app_type) || fallbackKey;
        return {
          rowId: `row_${idx}_${k}`,
          appKey: k,
          appId: String(it.app_id || '').trim() || idByApp.get(k) || '',
          orders: String(Math.max(0, Number(it.orders_count) || 0)),
        };
      });
    }

    if (assigned.length > 0) {
      const total = Number(session.orders_count ?? 0);
      return assigned.map((a, idx) => ({
        rowId: `row_${idx}_${a.app_type}`,
        appKey: a.app_type,
        appId: a.app_id || '',
        orders: String(idx === 0 ? total : 0),
      }));
    }

    const fallbackId = String(
      (session as any).application_id ||
        (session.employee as any)?.application_id ||
        empRecord?.application_id ||
        ''
    ).trim();
    return [{ rowId: `row_0_${fallbackKey}`, appKey: fallbackKey, appId: fallbackId, orders: String(Number(session.orders_count ?? 0)) }];
  }, [session, empRecord]);

  const [appRows, setAppRows] = useState<EditableAppRow[]>(initialRows);
  const [startDate, setStartDate] = useState(() => toDateStr(session.start_time));
  const [startTime, setStartTime] = useState(() => toTimeStr(session.start_time));
  const [startKm, setStartKm] = useState(() => String(session.start_km ?? 0));
  const [endDate, setEndDate] = useState(() => toDateStr(session.end_time || session.start_time));
  const [endTime, setEndTime] = useState(() => toTimeStr(session.end_time || session.start_time));
  const [endKm, setEndKm] = useState(() => String(session.end_km ?? 0));
  const [fuel, setFuel] = useState(() => String(session.fuel_cost ?? 0));
  const [motorcycleNumber, setMotorcycleNumber] = useState(() => String(session.motorcycle_number || '').trim());
  const [vehicleType, setVehicleType] = useState(() => String((session as any).vehicle_type || '').trim());
  const [datePickerTarget, setDatePickerTarget] = useState<'START' | 'END' | null>(null);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);
  const [identifiers, setIdentifiers] = useState<SupervisorIdentOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      setKeyboardHeight(e?.endCoordinates?.height || 260);
    });
    const s2 = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [res, vehicleList]: [any, VehicleItem[]] = await Promise.all([
          apiRequest('/target/identifiers'),
          operationsApi.getVehicles().catch(() => [] as VehicleItem[]),
        ]);
        const list: SupervisorIdentOption[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        if (!active) return;
        setIdentifiers(list);
        setVehicles(vehicleList);
        const urls = initialRows
          .map((r) => {
            const clean = (r.appId || '').trim().toLowerCase();
            const found = list.find((it) => (it.code || '').trim().toLowerCase() === clean || (it.name || '').trim().toLowerCase() === clean);
            return formatImageUrl(found?.image_url);
          })
          .filter((u): u is string => Boolean(u));
        if (urls.length > 0) {
          await Promise.race([Promise.all(urls.map((u) => Image.prefetch(u).catch(() => false))), new Promise((r) => setTimeout(r, 900))]);
        }
      } catch {
      } finally {
        if (active) setLoadingPage(false);
      }
    })();
    return () => { active = false; };
  }, [initialRows]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (vehiclePickerOpen) { setVehiclePickerOpen(false); return true; }
      if (pickerTarget) { setPickerTarget(null); return true; }
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [pickerTarget, vehiclePickerOpen, onClose]);

  const totalOrders = useMemo(
    () => appRows.reduce((sum, r) => sum + (Number(toEnglishDigits(r.orders)) || 0), 0),
    [appRows]
  );

  const liveDistance = useMemo(() => {
    const s = Number(toEnglishDigits(startKm)) || 0;
    const e = Number(toEnglishDigits(endKm)) || 0;
    return e >= s && e > 0 ? e - s : 0;
  }, [startKm, endKm]);

  const findIdent = (code: string) => {
    const clean = (code || '').trim().toLowerCase();
    if (!clean) return undefined;
    return identifiers.find(
      (it) =>
        (it.code || '').trim().toLowerCase() === clean ||
        (it.name || '').trim().toLowerCase() === clean
    );
  };

  const handleSave = async () => {
    if (submitting) return;
    const startVal = Number(toEnglishDigits(startKm)) || 0;
    const endVal = Number(toEnglishDigits(endKm)) || 0;
    if (endVal > 0 && endVal < startVal) {
      showBottomAlert({
        type: 'warning',
        title: 'تنبيه قراءة العداد',
        message: 'كيلو النهاية لا يمكن أن يكون أقل من كيلو البداية.',
      });
      return;
    }

    if (appRows.length === 0) {
      showBottomAlert({ type: 'warning', title: 'تنبيه التطبيقات', message: 'أضف تطبيقاً أو معرفاً واحداً على الأقل قبل الحفظ.' });
      return;
    }

    const appOrdersPayload = appRows.map((r) => ({
      app_type: r.appKey,
      app_id: r.appId.trim() || undefined,
      orders_count: Math.max(0, Number(toEnglishDigits(r.orders)) || 0),
    }));
    const fuelVal = Number(toEnglishDigits(fuel)) || 0;
    const startIso = combineDateTimeIso(startDate, startTime);
    const endIso = combineDateTimeIso(endDate, endTime);
    const primaryAppId = appOrdersPayload.find((a) => a.app_id)?.app_id;

    try {
      setSubmitting(true);
      const cleanPlate = motorcycleNumber.trim();
      await supervisorApi.reviewSession({
        sessionId: session.id, isReviewed: mode === 'review', ordersCount: totalOrders,
        appOrders: appOrdersPayload, fuelCost: fuelVal, startKm: startVal, endKm: endVal,
        startTime: startIso, endTime: endIso, applicationId: primaryAppId,
        motorcycleNumber: cleanPlate || undefined, vehicleType: vehicleType || undefined,
        reviewNotes: session.review_notes || (mode === 'review' ? 'تمت المراجعة والاعتماد' : ''),
      });

      onSaved({
        is_reviewed: mode === 'review' ? true : session.is_reviewed,
        orders_count: totalOrders, app_orders_json: JSON.stringify(appOrdersPayload),
        fuel_cost: fuelVal, start_km: startVal, end_km: endVal,
        distance: endVal >= startVal ? endVal - startVal : session.distance,
        ...(cleanPlate ? { motorcycle_number: cleanPlate } : {}),
        ...(vehicleType ? { vehicle_type: vehicleType } : {}),
        ...(startIso ? { start_time: startIso } : {}), ...(endIso ? { end_time: endIso } : {}),
        ...(primaryAppId ? { application_id: primaryAppId } : {}),
        ...(appOrdersPayload[0]?.app_type ? { application_type: appOrdersPayload[0].app_type } : {}),
      } as Partial<WorkSession>);
    } catch (e: any) {
      showBottomAlert({ type: 'error', title: 'فشل حفظ التعديل', message: e?.response?.data?.error || e?.message || 'تعذر حفظ تعديلات الشفت.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (vehiclePickerOpen) {
    return (
      <SessionEditVehiclePicker
        currentPlate={motorcycleNumber} vehicles={vehicles}
        colors={colors} isDarkMode={isDarkMode} isRTL={isRTL}
        onSelect={(plate, vType) => { setMotorcycleNumber(plate); if (vType) setVehicleType(vType); setVehiclePickerOpen(false); }}
        onClose={() => setVehiclePickerOpen(false)}
      />
    );
  }

  if (pickerTarget) {
    const targetRow = pickerTarget.mode === 'replace' ? appRows.find((r) => r.rowId === pickerTarget.rowId) : null;
    return (
      <SessionEditIdentifierPicker
        initialAppKey="all" currentCode={targetRow?.appId || ''}
        identifiers={identifiers} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL}
        onSelect={(code, resolvedAppKey) => {
          if (pickerTarget.mode === 'replace') {
            setAppRows((prev) => prev.map((r) => (r.rowId === pickerTarget.rowId ? { ...r, appKey: resolvedAppKey, appId: code } : r)));
          } else {
            setAppRows((prev) => [...prev, { rowId: `row_${Date.now()}_${resolvedAppKey}`, appKey: resolvedAppKey, appId: code, orders: '0' }]);
          }
          setPickerTarget(null);
        }}
        onClose={() => setPickerTarget(null)}
      />
    );
  }

  if (loadingPage) {
    return <SupervisorSessionEditSkeleton rowCount={appRows.length} colors={colors} isDarkMode={isDarkMode} isRTL={isRTL} />;
  }

  return (
    <View style={[styles.page, { backgroundColor: 'transparent' }]}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollBody,
          { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 48 : 36 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Per-App Orders & Identifiers Card (Clean top — no extra banner card!) */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHead, { flexDirection: rowDir }]}>
            <View style={[styles.cardHeadLeft, { flexDirection: rowDir }]}>
              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.75}
                style={[styles.iconBox, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}
              >
                <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={17} color={colors.textPrimary} />
              </TouchableOpacity>
              <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>التطبيقات والطلبات</Text>
                <Text style={[styles.heroMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {empName}{liveDistance > 0 ? ` • ${liveDistance} كم` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.totalPill}>
              <Text style={styles.totalPillText}>الإجمالي: {totalOrders}</Text>
            </View>
          </View>

          {appRows.map((row) => {
            const meta = getAppDisplayMeta(row.appKey, 'ar');
            const ident = findIdent(row.appId);
            const photo = formatImageUrl(ident?.image_url);
            const displayName = (ident?.name || '').trim() || (row.appId ? `#${row.appId}` : meta.label);
            return (
              <View key={row.rowId} style={[styles.appEditRow, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8fafc', borderColor: colors.border }]}>
                <View style={[styles.appTopLine, { flexDirection: rowDir }]}>
                  <View style={[styles.personGroup, { flexDirection: rowDir }]}>
                    <View style={styles.avatarWrap}>
                      <View style={[styles.avatarCircle, { backgroundColor: isDarkMode ? '#1e293b' : '#e2e8f0', borderColor: colors.border }]}>
                        {photo ? <Image source={{ uri: photo }} style={styles.avatarImg} resizeMode="cover" /> : <Ionicons name="person" size={17} color={colors.textSecondary} />}
                      </View>
                      <View style={[styles.logoBadge, { backgroundColor: colors.card, borderColor: colors.border }, isRTL ? { left: -3 } : { right: -3 }]}>
                        <Image source={getPlatformLogo(row.appKey)} style={styles.logo} resizeMode="cover" />
                      </View>
                    </View>
                    <Text style={[styles.identName, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={1}>{displayName}</Text>
                  </View>
                  <View style={[styles.rowActionBtns, { flexDirection: rowDir }]}>
                    <TouchableOpacity activeOpacity={0.78} onPress={() => setPickerTarget({ mode: 'replace', rowId: row.rowId, appKey: row.appKey })} style={[styles.changeIdBtn, { borderColor: colors.primary + '55', backgroundColor: colors.primary + '14' }]}>
                      <Ionicons name="swap-horizontal" size={13} color={colors.primary} />
                      <Text style={[styles.changeIdText, { color: colors.primary }]}>تغيير</Text>
                    </TouchableOpacity>
                    <TouchableOpacity activeOpacity={0.78} onPress={() => setAppRows((prev) => prev.filter((r) => r.rowId !== row.rowId))} style={[styles.deleteRowBtn, { borderColor: '#ef444444', backgroundColor: isDarkMode ? 'rgba(239,68,68,0.14)' : '#fef2f2' }]}>
                      <Ionicons name="trash-outline" size={14} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={[styles.ordersInputRow, { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.inputBorder }]}>
                  <Text style={[styles.ordersInputLbl, { color: colors.textSecondary }]}>عدد الطلبات</Text>
                  <TextInput
                    style={[styles.ordersInput, { color: colors.textPrimary, backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : '#f1f5f9' }]}
                    keyboardType="numeric" placeholder="0" placeholderTextColor="#94a3b8" value={row.orders}
                    onChangeText={(v) => {
                      const clean = toEnglishDigits(v).replace(/[^0-9]/g, '');
                      setAppRows((prev) => prev.map((r) => (r.rowId === row.rowId ? { ...r, orders: clean } : r)));
                    }}
                  />
                </View>
              </View>
            );
          })}
          <TouchableOpacity activeOpacity={0.8} onPress={() => setPickerTarget({ mode: 'add' })} style={[styles.addAppBtn, { flexDirection: rowDir, borderColor: colors.primary + '66', backgroundColor: isDarkMode ? 'rgba(234,88,12,0.08)' : '#fff7ed' }]}>
            <Ionicons name="add-circle-outline" size={17} color={colors.primary} />
            <Text style={[styles.addAppBtnText, { color: colors.primary }]}>إضافة تطبيق / معرف</Text>
          </TouchableOpacity>
        </View>

        {/* 1b. Vehicle / Bike Card */}
        <SessionEditVehicleCard
          motorcycleNumber={motorcycleNumber}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onPressChange={() => setVehiclePickerOpen(true)}
        />

        {/* 2. Start & End Odometer / Time Card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHeadLeft, { flexDirection: rowDir }]}>
            <View style={[styles.iconBox, { backgroundColor: isDarkMode ? 'rgba(234,88,12,0.18)' : '#fff7ed' }]}>
              <Ionicons name="speedometer-outline" size={17} color="#ea580c" />
            </View>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>العداد والوقت</Text>
          </View>

          <View style={[styles.tripleRow, { flexDirection: rowDir }]}>
            <View style={{ flex: 1.2 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>تاريخ البدء</Text>
              <TouchableOpacity onPress={() => setDatePickerTarget('START')} style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Text style={[styles.dateText, { color: colors.textPrimary }]}>{startDate || '---'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 0.9 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>وقت البدء</Text>
              <TextInput style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]} value={startTime} onFocus={() => setTimeout(() => scrollRef.current?.scrollTo({ y: 200, animated: true }), 120)} onChangeText={(v) => setStartTime(toEnglishDigits(v))} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>كيلو البدء</Text>
              <TextInput style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]} keyboardType="numeric" value={startKm} onFocus={() => setTimeout(() => scrollRef.current?.scrollTo({ y: 200, animated: true }), 120)} onChangeText={(v) => setStartKm(toEnglishDigits(v))} />
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={[styles.tripleRow, { flexDirection: rowDir }]}>
            <View style={{ flex: 1.2 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>تاريخ النهاية</Text>
              <TouchableOpacity onPress={() => setDatePickerTarget('END')} style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Text style={[styles.dateText, { color: colors.textPrimary }]}>{endDate || '---'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 0.9 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>وقت النهاية</Text>
              <TextInput style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]} value={endTime} onFocus={() => setTimeout(() => scrollRef.current?.scrollTo({ y: 260, animated: true }), 120)} onChangeText={(v) => setEndTime(toEnglishDigits(v))} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>كيلو النهاية</Text>
              <TextInput style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]} keyboardType="numeric" value={endKm} onFocus={() => setTimeout(() => scrollRef.current?.scrollTo({ y: 260, animated: true }), 120)} onChangeText={(v) => setEndKm(toEnglishDigits(v))} />
            </View>
          </View>
        </View>

        {/* 3. Compact Fuel Card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.fuelRow, { flexDirection: rowDir }]}>
            <View style={[styles.cardHeadLeft, { flexDirection: rowDir }]}>
              <View style={[styles.iconBox, { backgroundColor: isDarkMode ? 'rgba(245,158,11,0.18)' : '#fef3c7' }]}>
                <MaterialCommunityIcons name="gas-station-outline" size={18} color="#d97706" />
              </View>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>تكلفة البنزين</Text>
            </View>
            <View style={[styles.fuelInputWrap, { flexDirection: rowDir, backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <TextInput
                style={[styles.fuelInput, { color: colors.textPrimary }]}
                keyboardType="numeric" placeholder="0" placeholderTextColor="#94a3b8" value={fuel}
                onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120)}
                onChangeText={(v) => setFuel(toEnglishDigits(v).replace(/[^0-9.]/g, ''))}
              />
              <Text style={[styles.fuelUnit, { color: colors.textSecondary }]}>ر.س</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85} disabled={submitting} onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: '#10b981', opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? <ActivityIndicator color="#ffffff" /> : (
            <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-done-circle" size={20} color="#ffffff" />
              <Text style={styles.saveBtnText}>{mode === 'review' ? 'حفظ واعتماد البيانات' : 'حفظ التعديلات'}</Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      <DatePickerBottomSheet
        visible={Boolean(datePickerTarget)} selectedDate={datePickerTarget === 'START' ? startDate : endDate}
        colors={colors} isDarkMode={isDarkMode} isRTL={isRTL}
        onSelectDate={(d) => { if (datePickerTarget === 'START') setStartDate(d); else if (datePickerTarget === 'END') setEndDate(d); setDatePickerTarget(null); }}
        onClose={() => setDatePickerTarget(null)}
      />
    </View>
  );
};
