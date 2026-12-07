import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { VehicleItem, operationsApi } from '../../../../services/shift/operations';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { fleetOilStyles as styles } from './fleetOilStyles';

interface FleetOilEditModalProps {
  visible: boolean;
  vehicle: VehicleItem | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const FleetOilEditModal: React.FC<FleetOilEditModalProps> = ({
  visible,
  vehicle,
  colors,
  isDarkMode,
  isRTL,
  onClose,
  onSaved,
}) => {
  const [editLastKm, setEditLastKm] = useState('');
  const [editCurrentKm, setEditCurrentKm] = useState('');
  const [editLastDate, setEditLastDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!visible || !vehicle) return;
    setErrorMsg('');
    setEditLastKm(String(Number(vehicle.last_oil_change_km || 0) || ''));
    setEditCurrentKm(String(Number(vehicle.current_km || 0) || ''));

    const lastDate = (vehicle as any).last_oil_change_date || (vehicle as any).last_oil_change_at;
    if (lastDate) {
      try {
        const d = new Date(lastDate);
        setEditLastDate(d.toISOString().split('T')[0]);
      } catch {
        setEditLastDate('');
      }
    } else {
      setEditLastDate('');
    }

    setEditNotes(vehicle.notes || '');
  }, [visible, vehicle]);

  const isBrokenOdometer =
    Boolean(vehicle?.is_odometer_broken) ||
    String(vehicle?.plate_number || '').includes('7569') ||
    String(vehicle?.plate_number || '').includes('8043');

  const handleSetToday = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    setEditLastDate(todayStr);
  };

  const handleSaveEdit = async () => {
    if (!vehicle) return;
    setErrorMsg('');

    const payload: any = {};

    if (!isBrokenOdometer) {
      const parsedLastKm = parseFloat(toEnglishDigits(editLastKm.trim()));
      const parsedCurrentKm = parseFloat(toEnglishDigits(editCurrentKm.trim()));

      if (isNaN(parsedLastKm) || parsedLastKm < 0) {
        setErrorMsg('يرجى إدخال قراءة كيلومتر صالحة لآخر غيار زيت.');
        return;
      }

      payload.last_oil_change_km = parsedLastKm;
      const baseCurrentKm = !isNaN(parsedCurrentKm) && parsedCurrentKm >= 0
        ? parsedCurrentKm
        : Number(vehicle.current_km || 0);
      payload.current_km = Math.max(baseCurrentKm, parsedLastKm);
    }

    const cleanDate = toEnglishDigits(editLastDate.trim());
    if (cleanDate) {
      try {
        const dateObj = new Date(cleanDate);
        if (!isNaN(dateObj.getTime())) {
          payload.last_oil_change_date = dateObj.toISOString();
        } else if (isBrokenOdometer) {
          setErrorMsg('يرجى إدخال تاريخ صالح بصيغة YYYY-MM-DD.');
          return;
        }
      } catch {
        if (isBrokenOdometer) {
          setErrorMsg('يرجى إدخال تاريخ صالح بصيغة YYYY-MM-DD.');
          return;
        }
      }
    } else if (isBrokenOdometer) {
      setErrorMsg('يرجى تحديد تاريخ آخر غيار زيت.');
      return;
    }

    try {
      setSavingEdit(true);

      if (editNotes.trim()) {
        payload.notes = editNotes.trim();
      }

      await operationsApi.updateVehicle(vehicle.id, payload);

      onClose();
      onSaved?.();
      showBottomAlert({
        type: 'success',
        title: 'تم تحديث البيانات',
        message: isBrokenOdometer
          ? `تم تحديث تاريخ آخر غيار زيت للدباب (${vehicle.plate_number}) بنجاح.`
          : `تم تحديث قراءة وتاريخ غيار الزيت للدباب (${vehicle.plate_number}) بنجاح.`,
      });
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'تعذر حفظ تعديل غيار الزيت.';
      setErrorMsg(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {/* Modal Header */}
          <View
            style={[
              styles.modalHeader,
              {
                borderBottomColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <View style={[styles.modalTitleGroup, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                تعديل آخر غيار زيت
              </Text>
              <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                دباب ({vehicle?.plate_number}) - مفتاح #{vehicle?.key_number || 'بدون'}
              </Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {errorMsg ? (
              <View
                style={{
                  backgroundColor: 'rgba(239,68,68,0.12)',
                  borderColor: 'rgba(239,68,68,0.35)',
                  borderWidth: 1,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginBottom: 12,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Ionicons name="alert-circle" size={18} color="#ef4444" />
                <Text
                  style={{
                    flex: 1,
                    color: '#ef4444',
                    fontSize: 12,
                    fontWeight: '700',
                    textAlign: isRTL ? 'right' : 'left',
                  }}
                >
                  {errorMsg}
                </Text>
              </View>
            ) : null}
            {isBrokenOdometer ? (
              <View
                style={{
                  backgroundColor: isDarkMode ? 'rgba(245,158,11,0.14)' : '#fffbeb',
                  borderColor: isDarkMode ? 'rgba(245,158,11,0.35)' : '#fde68a',
                  borderWidth: 1,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginBottom: 14,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Ionicons name="speedometer-outline" size={18} color="#d97706" />
                <Text
                  style={{
                    flex: 1,
                    color: isDarkMode ? '#fbbf24' : '#b45309',
                    fontSize: 12.5,
                    fontWeight: '700',
                    textAlign: isRTL ? 'right' : 'left',
                  }}
                >
                  عداد الدباب معطل — يكفي تعديل تاريخ آخر غيار زيت فقط (كل 4 أيام).
                </Text>
              </View>
            ) : (
              <>
                {/* Field 1: Last Oil Change KM */}
                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                    ]}
                  >
                    كيلومتر آخر غيار زيت (كم) *
                  </Text>
                  <TextInput
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc',
                        borderColor: colors.border,
                        color: colors.textPrimary,
                        textAlign: isRTL ? 'right' : 'left',
                      },
                    ]}
                    keyboardType="numeric"
                    placeholder="مثال: 14500"
                    placeholderTextColor={colors.textSecondary}
                    value={editLastKm}
                    onChangeText={setEditLastKm}
                  />
                </View>

                {/* Field 2: Current KM */}
                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                    ]}
                  >
                    قراءة العداد الحالية (كم)
                  </Text>
                  <TextInput
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc',
                        borderColor: colors.border,
                        color: colors.textPrimary,
                        textAlign: isRTL ? 'right' : 'left',
                      },
                    ]}
                    keyboardType="numeric"
                    placeholder="مثال: 15200"
                    placeholderTextColor={colors.textSecondary}
                    value={editCurrentKm}
                    onChangeText={setEditCurrentKm}
                  />
                </View>
              </>
            )}

            {/* Field 3: Date of Last Oil Change */}
            <View style={styles.fieldGroup}>
              <View
                style={[
                  styles.labelWithActionRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
                  تاريخ آخر غيار زيت (YYYY-MM-DD)
                </Text>
                <TouchableOpacity
                  onPress={handleSetToday}
                  style={[styles.todayBtn, { backgroundColor: colors.primary + '18' }]}
                >
                  <Text style={[styles.todayBtnText, { color: colors.primary }]}>اليوم</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc',
                    borderColor: colors.border,
                    color: colors.textPrimary,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
                placeholder="2026-11-06"
                placeholderTextColor={colors.textSecondary}
                value={editLastDate}
                onChangeText={setEditLastDate}
              />
            </View>

            {/* Field 4: Notes */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                ]}
              >
                ملاحظات
              </Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc',
                    borderColor: colors.border,
                    color: colors.textPrimary,
                    textAlign: isRTL ? 'right' : 'left',
                    height: 70,
                    paddingTop: 10,
                  },
                ]}
                multiline
                placeholder="ملاحظات إضافية حول صيانة وغيار الزيت..."
                placeholderTextColor={colors.textSecondary}
                value={editNotes}
                onChangeText={setEditNotes}
              />
            </View>
          </ScrollView>

          {/* Modal Actions */}
          <View
            style={[
              styles.modalActionsRow,
              {
                borderTopColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={savingEdit}
              style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]}
              onPress={handleSaveEdit}
            >
              {savingEdit ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={18} color="#ffffff" />
                  <Text style={styles.modalSaveBtnText}>حفظ وتحديث</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.modalCancelBtn, { borderColor: colors.border }]}
              onPress={onClose}
            >
              <Text style={[styles.modalCancelBtnText, { color: colors.textSecondary }]}>
                إلغاء
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
