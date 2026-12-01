import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  BackHandler,
  Image,
} from 'react-native';
import { supervisorSessionEditStyles as styles } from './supervisorSessionEditStyles';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, WorkSession } from '../../../types/delegate';
import { DelegateWithStatus, supervisorApi } from '../services/supervisorApi';
import { apiRequest } from '../../../services/api/apiClientCore';
import { formatImageUrl } from '../../../services/api';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { DatePickerBottomSheet } from '../../../components/modals/common/DatePicker';
import { showBottomAlert } from '../../../components/modals/common/ActionAlert';
import {
  getAppDisplayMeta,
  MultiAppKey,
  normalizeAppKey,
  parseAssignedApps,
  parseSessionAppOrders,
} from '../../../utils/assignedAppsHelper';
import {
  combineDateTimeIso,
  toDateStr,
  toTimeStr,
} from '../screens/approvals/approvalsHelpers';
import {
  SessionEditIdentifierPicker,
  SupervisorIdentOption,
} from './SessionEditIdentifierPicker';

const KEETA_LOGO = require('../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../assets/images/platforms/HungerStation.png');

function getPlatformLogo(key: MultiAppKey) {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
}

interface EditableAppRow {
  appKey: MultiAppKey;
  appId: string;
  orders: string;
}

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
    const merged = new Map<MultiAppKey, { appId: string; orders: number }>();

    // Seed from assigned apps first so ALL assigned apps (e.g. 2 apps) always appear for editing
    assigned.forEach((a) => {
      merged.set(a.app_type, { appId: a.app_id || '', orders: 0 });
    });
    parsed.forEach((it) => {
      const k = normalizeAppKey(it.app_type);
      if (!k) return;
      const prev = merged.get(k);
      merged.set(k, {
        appId: String(it.app_id || '').trim() || prev?.appId || idByApp.get(k) || '',
        orders: (prev?.orders || 0) + Math.max(0, Number(it.orders_count) || 0),
      });
    });

    if (merged.size === 0) {
      const fallbackId = String(
        (session as any).application_id ||
          (session.employee as any)?.application_id ||
          empRecord?.application_id ||
          ''
      ).trim();
      merged.set(fallbackKey, { appId: fallbackId, orders: Number(session.orders_count ?? 0) });
    }

    return Array.from(merged.entries()).map(([appKey, v]) => ({
      appKey,
      appId: v.appId,
      orders: String(v.orders),
    }));
  }, [session, empRecord]);

  const [appRows, setAppRows] = useState<EditableAppRow[]>(initialRows);
  const [startDate, setStartDate] = useState(() => toDateStr(session.start_time));
  const [startTime, setStartTime] = useState(() => toTimeStr(session.start_time));
  const [startKm, setStartKm] = useState(() => String(session.start_km ?? 0));
  const [endDate, setEndDate] = useState(() => toDateStr(session.end_time || session.start_time));
  const [endTime, setEndTime] = useState(() => toTimeStr(session.end_time || session.start_time));
  const [endKm, setEndKm] = useState(() => String(session.end_km ?? 0));
  const [fuel, setFuel] = useState(() => String(session.fuel_cost ?? 0));
  const [reviewNotes, setReviewNotes] = useState(() => session.review_notes || '');
  const [datePickerTarget, setDatePickerTarget] = useState<'START' | 'END' | null>(null);
  const [pickerAppKey, setPickerAppKey] = useState<MultiAppKey | null>(null);
  const [identifiers, setIdentifiers] = useState<SupervisorIdentOption[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/target/identifiers')
      .then((res: any) => {
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        if (active) setIdentifiers(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pickerAppKey) {
        setPickerAppKey(null);
        return true;
      }
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [pickerAppKey, onClose]);

  const totalOrders = useMemo(
    () => appRows.reduce((sum, r) => sum + (Number(toEnglishDigits(r.orders)) || 0), 0),
    [appRows]
  );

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
      await supervisorApi.reviewSession({
        sessionId: session.id,
        isReviewed: mode === 'review',
        ordersCount: totalOrders,
        appOrders: appOrdersPayload,
        fuelCost: fuelVal,
        startKm: startVal,
        endKm: endVal,
        startTime: startIso,
        endTime: endIso,
        applicationId: primaryAppId,
        reviewNotes: reviewNotes.trim() || (mode === 'review' ? 'تمت المراجعة والاعتماد' : ''),
      });

      onSaved({
        is_reviewed: mode === 'review' ? true : session.is_reviewed,
        orders_count: totalOrders,
        app_orders_json: JSON.stringify(appOrdersPayload),
        fuel_cost: fuelVal,
        start_km: startVal,
        end_km: endVal,
        distance: endVal >= startVal ? endVal - startVal : session.distance,
        ...(startIso ? { start_time: startIso } : {}),
        ...(endIso ? { end_time: endIso } : {}),
        ...(primaryAppId ? { application_id: primaryAppId } : {}),
        review_notes: reviewNotes.trim(),
      } as Partial<WorkSession>);
    } catch (e: any) {
      showBottomAlert({
        type: 'error',
        title: 'فشل حفظ التعديل',
        message: e?.response?.data?.error || e?.message || 'تعذر حفظ تعديلات الشفت.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (pickerAppKey) {
    const targetRow = appRows.find((r) => r.appKey === pickerAppKey);
    const meta = getAppDisplayMeta(pickerAppKey, 'ar');
    return (
      <SessionEditIdentifierPicker
        appKey={pickerAppKey}
        appLabel={meta.label}
        currentCode={targetRow?.appId || ''}
        identifiers={identifiers}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onSelect={(code) => {
          setAppRows((prev) =>
            prev.map((r) => (r.appKey === pickerAppKey ? { ...r, appId: code } : r))
          );
          setPickerAppKey(null);
        }}
        onClose={() => setPickerAppKey(null)}
      />
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.bg }]}>
      {/* Full-Page Top Header */}
      <View style={[styles.header, { flexDirection: rowDir, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onClose} style={styles.backBtn} activeOpacity={0.75}>
          <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            تعديل بيانات الشفت
          </Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
            {empName} {session.motorcycle_number ? `• ${session.motorcycle_number}` : ''}
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollBody}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Per-App Orders & Identifiers Card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHead, { flexDirection: rowDir }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>التطبيقات والطلبات</Text>
            <View style={styles.totalPill}>
              <Text style={styles.totalPillText}>الإجمالي: {totalOrders} طلب</Text>
            </View>
          </View>

          {appRows.map((row) => {
            const meta = getAppDisplayMeta(row.appKey, 'ar');
            const ident = findIdent(row.appId);
            const photo = formatImageUrl(ident?.image_url);
            const displayName = (ident?.name || '').trim() || (row.appId ? `#${row.appId}` : meta.label);

            return (
              <View
                key={row.appKey}
                style={[
                  styles.appEditRow,
                  {
                    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8fafc',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.appTopLine, { flexDirection: rowDir }]}>
                  <View style={[styles.personGroup, { flexDirection: rowDir }]}>
                    <View style={styles.avatarWrap}>
                      <View style={[styles.avatarCircle, { backgroundColor: isDarkMode ? '#1e293b' : '#e2e8f0', borderColor: colors.border }]}>
                        {photo ? (
                          <Image source={{ uri: photo }} style={styles.avatarImg} resizeMode="cover" />
                        ) : (
                          <Ionicons name="person" size={17} color={colors.textSecondary} />
                        )}
                      </View>
                      <View style={[styles.logoBadge, { backgroundColor: colors.card, borderColor: colors.border }, isRTL ? { left: -3 } : { right: -3 }]}>
                        <Image source={getPlatformLogo(row.appKey)} style={styles.logo} resizeMode="cover" />
                      </View>
                    </View>
                    <Text style={[styles.identName, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={1}>
                      {displayName}
                    </Text>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => setPickerAppKey(row.appKey)}
                    style={[styles.changeIdBtn, { borderColor: colors.primary + '55', backgroundColor: colors.primary + '14' }]}
                  >
                    <Ionicons name="swap-horizontal" size={14} color={colors.primary} />
                    <Text style={[styles.changeIdText, { color: colors.primary }]}>تغيير المعرف</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.ordersInputRow, { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.inputBorder }]}>
                  <Text style={[styles.ordersInputLbl, { color: colors.textSecondary }]}>عدد الطلبات</Text>
                  <TextInput
                    style={[styles.ordersInput, { color: colors.textPrimary }]}
                    keyboardType="numeric"
                    value={row.orders}
                    onChangeText={(v) => {
                      const clean = toEnglishDigits(v).replace(/[^0-9]/g, '');
                      setAppRows((prev) =>
                        prev.map((r) => (r.appKey === row.appKey ? { ...r, orders: clean } : r))
                      );
                    }}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {/* 2. Start & End Odometer / Time Card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
            العداد والوقت
          </Text>

          <View style={[styles.tripleRow, { flexDirection: rowDir }]}>
            <View style={{ flex: 1.2 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>تاريخ البدء</Text>
              <TouchableOpacity
                onPress={() => setDatePickerTarget('START')}
                style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
              >
                <Text style={[styles.dateText, { color: colors.textPrimary }]}>{startDate || '---'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 0.9 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>وقت البدء</Text>
              <TextInput
                style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                value={startTime}
                onChangeText={(v) => setStartTime(toEnglishDigits(v))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>كيلو البدء</Text>
              <TextInput
                style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={startKm}
                onChangeText={(v) => setStartKm(toEnglishDigits(v))}
              />
            </View>
          </View>

          <View style={[styles.tripleRow, { flexDirection: rowDir }]}>
            <View style={{ flex: 1.2 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>تاريخ النهاية</Text>
              <TouchableOpacity
                onPress={() => setDatePickerTarget('END')}
                style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
              >
                <Text style={[styles.dateText, { color: colors.textPrimary }]}>{endDate || '---'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 0.9 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>وقت النهاية</Text>
              <TextInput
                style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                value={endTime}
                onChangeText={(v) => setEndTime(toEnglishDigits(v))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>كيلو النهاية</Text>
              <TextInput
                style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={endKm}
                onChangeText={(v) => setEndKm(toEnglishDigits(v))}
              />
            </View>
          </View>
        </View>

        {/* 3. Fuel & Notes Card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt }]}>البنزين (ر.س)</Text>
          <TextInput
            style={[styles.inputBox, styles.centerInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
            keyboardType="numeric"
            value={fuel}
            onChangeText={(v) => setFuel(toEnglishDigits(v).replace(/[^0-9.]/g, ''))}
          />

          <Text style={[styles.lbl, { color: colors.textSecondary, textAlign: alignTxt, marginTop: 8 }]}>
            ملاحظات المشرف
          </Text>
          <TextInput
            style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary, textAlign: alignTxt, paddingHorizontal: 12 }]}
            placeholder="ملاحظات اختيارية..."
            placeholderTextColor={colors.textSecondary}
            value={reviewNotes}
            onChangeText={setReviewNotes}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={submitting}
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: '#10b981', opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-done-circle" size={20} color="#ffffff" />
              <Text style={styles.saveBtnText}>
                {mode === 'review' ? 'حفظ واعتماد البيانات' : 'حفظ التعديلات'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      <DatePickerBottomSheet
        visible={Boolean(datePickerTarget)}
        selectedDate={datePickerTarget === 'START' ? startDate : endDate}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onSelectDate={(d) => {
          if (datePickerTarget === 'START') setStartDate(d);
          else if (datePickerTarget === 'END') setEndDate(d);
          setDatePickerTarget(null);
        }}
        onClose={() => setDatePickerTarget(null)}
      />
    </View>
  );
};
