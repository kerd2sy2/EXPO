import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { formatImageUrl } from '../../../../services/api';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { copyTextToClipboard } from './mediaHelpers';
import { editEmployeeStyles as styles } from './styles';
import { EmployeeVehicleSection } from './VehicleSection';
import { EmployeeDocsSection } from './DocsSection';
import { EmployeePlatformSection } from './PlatformSection';
import { useKeyboardHeight } from '../../../../hooks/app/useKeyboardHeight';

export interface EmployeeEditFormBodyProps {
  errorMsg: string;
  name: string;
  setName: (v: string) => void;
  personalImage?: string;
  onPickPersonalImage?: () => void;
  phone: string;
  setPhone: (v: string) => void;
  onPickContactPhone?: () => void;
  nationalId: string;
  setNationalId: (v: string) => void;
  employeeNumber: string;
  setEmployeeNumber: (v: string) => void;
  iqamaExpirationDate: string;
  setIqamaExpirationDate: (v: string) => void;
  licenseExpirationDate?: string;
  setLicenseExpirationDate?: (v: string) => void;
  nationalIdImage?: string;
  drivingLicenseImage?: string;
  scanningDoc?: 'iqama' | 'license' | 'personal' | null;
  onPickDoc?: (kind: 'iqama' | 'license', fromCamera: boolean) => void;
  workStatus?: 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE';
  setWorkStatus?: (v: 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE') => void;
  jobRole: string;
  setJobRole: (v: string) => void;
  shift: string;
  setShift: (v: string) => void;
  vehicleType: string;
  setVehicleType: (v: string) => void;
  motorcycleNumber: string;
  setMotorcycleNumber: (v: string) => void;
  keyNumber: string;
  setKeyNumber: (v: string) => void;
  plateComponents: { digits: string; letters: string };
  onOpenPlatePicker: () => void;
  applicationType: string;
  assignedAppsMap?: Partial<Record<'keeta' | 'ninja' | 'hungerstation', string>>;
  onSelectDeliveryApp: (key: string) => void;
  applicationId: string;
  setApplicationId: (v: string) => void;
  selectedIdentifierInfo?: { name: string; code: string; imageUrl?: string } | null;
  onOpenIdentifierPicker: () => void;
  showPasswordSection: boolean;
  setShowPasswordSection: (v: boolean) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  lastSetPassword?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onScroll?: (event: any) => void;
}

const WORK_STATUS_OPTIONS = [
  { key: 'ACTIVE', label: 'نشط (قوة أساسية)', color: '#16a34a' },
  { key: 'SICK_LEAVE', label: 'إجازة مرضية', color: '#0284c7' },
  { key: 'DOC_ISSUE', label: 'مشكلة إقامة/رخصة', color: '#7c3aed' },
] as const;

/** Scrollable form body for editing delegate profile, documents, vehicle, platform ID, and password. */
export const EmployeeEditFormBody: React.FC<EmployeeEditFormBodyProps> = (props) => {
  const { colors, isDarkMode, isRTL } = props;
  const [copiedIqama, setCopiedIqama] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const keyboardHeight = useKeyboardHeight(true, true);
  const inputBg = isDarkMode ? '#1e293b' : '#f8fafc';
  const chipBg = isDarkMode ? '#1e293b' : '#f1f5f9';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const inputStyle = [
    styles.input,
    { backgroundColor: inputBg, borderColor: colors.border, color: colors.textPrimary, textAlign: alignTxt as 'right' | 'left' },
  ];
  const avatarUrl = formatImageUrl(props.personalImage);

  const handleCopyIqama = async () => {
    if (!props.nationalId.trim()) return;
    const ok = await copyTextToClipboard(props.nationalId);
    if (ok) {
      setCopiedIqama(true);
      setTimeout(() => setCopiedIqama(false), 1600);
    }
  };

  const handleCopySavedPass = async () => {
    if (!props.lastSetPassword) return;
    const ok = await copyTextToClipboard(props.lastSetPassword);
    if (ok) {
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 1600);
    }
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: 88 },
        keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 48 } : undefined,
      ]}
      keyboardShouldPersistTaps="handled"
      onScroll={props.onScroll}
      scrollEventThrottle={16}
    >
      {!!props.errorMsg && (
        <View style={[styles.errorBanner, { flexDirection: rowDir }]}>
          <Ionicons name="alert-circle" size={18} color="#ef4444" />
          <Text style={styles.errorBannerText}>{props.errorMsg}</Text>
        </View>
      )}

      {/* 1. بيانات الموظف: الاسم والصورة الشخصية + الهاتف + الإقامة + الوثائق + كلمة المرور */}
      <ModuleErrorBoundary moduleName="PersonalSection" colors={colors}>
        <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardTitleRow, { flexDirection: rowDir }]}>
            <View style={[styles.cardIconWrap, { backgroundColor: colors.primary + '18' }]}>
              <Ionicons name="person-outline" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>بيانات الموظف</Text>
          </View>

          {/* Photo + Name */}
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={props.onPickPersonalImage}
              style={{
                width: 66,
                height: 66,
                borderRadius: 33,
                backgroundColor: colors.primary + '16',
                borderWidth: 2,
                borderColor: colors.primary + '40',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {props.scanningDoc === 'personal' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={{ width: 66, height: 66 }} resizeMode="cover" />
              ) : (
                <Ionicons name="person" size={30} color={colors.primary} />
              )}
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>
                اسم الموظف *
              </Text>
              <TextInput
                style={inputStyle}
                value={props.name}
                onChangeText={props.setName}
                placeholder="الاسم الكامل"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </View>

          {/* Phone (contacts picker button inside input) */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>رقم الهاتف</Text>
            <View
              style={{
                height: 44,
                borderWidth: 1,
                borderRadius: 11,
                borderColor: colors.border,
                backgroundColor: inputBg,
                flexDirection: rowDir,
                alignItems: 'center',
                paddingHorizontal: 6,
              }}
            >
              <TextInput
                style={{
                  flex: 1,
                  height: '100%',
                  paddingHorizontal: 8,
                  fontSize: 14,
                  color: colors.textPrimary,
                  textAlign: alignTxt,
                }}
                value={props.phone}
                onChangeText={(v) => props.setPhone(toEnglishDigits(v))}
                placeholder="05xxxxxxxx"
                placeholderTextColor={colors.textSecondary}
                keyboardType="phone-pad"
              />
              {props.onPickContactPhone && (
                <TouchableOpacity
                  onPress={props.onPickContactPhone}
                  activeOpacity={0.7}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    backgroundColor: colors.primary + '16',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="person-add-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Iqama Number (copy button inside input) */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>رقم الإقامة *</Text>
            <View
              style={{
                height: 44,
                borderWidth: 1,
                borderRadius: 11,
                borderColor: colors.border,
                backgroundColor: inputBg,
                flexDirection: rowDir,
                alignItems: 'center',
                paddingHorizontal: 6,
              }}
            >
              <TextInput
                style={{
                  flex: 1,
                  height: '100%',
                  paddingHorizontal: 8,
                  fontSize: 14,
                  color: colors.textPrimary,
                  textAlign: alignTxt,
                }}
                value={props.nationalId}
                onChangeText={(v) => props.setNationalId(toEnglishDigits(v))}
                placeholder="10 خانات"
                placeholderTextColor={colors.textSecondary}
                keyboardType="number-pad"
              />
              <TouchableOpacity
                onPress={handleCopyIqama}
                disabled={!props.nationalId.trim()}
                activeOpacity={0.7}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  backgroundColor: copiedIqama ? '#16a34a20' : colors.primary + '16',
                  opacity: props.nationalId.trim() ? 1 : 0.4,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={copiedIqama ? 'checkmark' : 'copy-outline'}
                  size={17}
                  color={copiedIqama ? '#16a34a' : colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Iqama & License Expiry + Document Uploads (auto OCR) */}
          <EmployeeDocsSection
            iqamaExpirationDate={props.iqamaExpirationDate}
            setIqamaExpirationDate={props.setIqamaExpirationDate}
            licenseExpirationDate={props.licenseExpirationDate || ''}
            setLicenseExpirationDate={(v) => props.setLicenseExpirationDate?.(v)}
            nationalIdImage={props.nationalIdImage || ''}
            drivingLicenseImage={props.drivingLicenseImage || ''}
            scanningDoc={props.scanningDoc || null}
            onPickDoc={(kind, fromCamera) => props.onPickDoc?.(kind, fromCamera)}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
          />

          {/* Field Work Status */}
          {props.setWorkStatus && (
            <View style={[styles.inputGroup, { marginTop: 14, marginBottom: 14 }]}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>حالة القوة في الميدان</Text>
              <View style={[styles.chipsContainer, { flexDirection: rowDir }]}>
                {WORK_STATUS_OPTIONS.map((opt) => {
                  const selected = (props.workStatus || 'ACTIVE') === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => props.setWorkStatus?.(opt.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? opt.color + '20' : chipBg,
                          borderColor: selected ? opt.color : colors.border,
                        },
                      ]}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.chipText, { color: selected ? opt.color : colors.textPrimary, fontWeight: selected ? '800' : '600' }]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Saved Password Confirmation Pill (triggered from Header key icon) */}
          {!!props.lastSetPassword && (
            <View
              style={{
                marginTop: 4,
                flexDirection: rowDir,
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 11,
                backgroundColor: '#16a34a14',
                borderWidth: 1,
                borderColor: '#16a34a45',
              }}
            >
              <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6 }}>
                <Ionicons name="checkmark-circle" size={16} color="#16a34a" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#16a34a' }}>
                  كلمة المرور المعيّنة:
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary, letterSpacing: 1.5 }}>
                  {props.lastSetPassword}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleCopySavedPass}
                activeOpacity={0.7}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={{
                  flexDirection: rowDir,
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: copiedPass ? '#16a34a25' : colors.card,
                }}
              >
                <Ionicons
                  name={copiedPass ? 'checkmark' : 'copy-outline'}
                  size={14}
                  color={copiedPass ? '#16a34a' : colors.primary}
                />
                <Text style={{ fontSize: 11, fontWeight: '700', color: copiedPass ? '#16a34a' : colors.primary }}>
                  {copiedPass ? 'تم النسخ' : 'نسخ'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ModuleErrorBoundary>

      <ModuleErrorBoundary moduleName="VehicleSection" colors={colors}>
        <EmployeeVehicleSection
          keyNumber={props.keyNumber}
          setKeyNumber={props.setKeyNumber}
          motorcycleNumber={props.motorcycleNumber}
          setMotorcycleNumber={props.setMotorcycleNumber}
          vehicleType={props.vehicleType}
          setVehicleType={props.setVehicleType}
          plateComponents={props.plateComponents}
          onOpenPlatePicker={props.onOpenPlatePicker}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      </ModuleErrorBoundary>

      <ModuleErrorBoundary moduleName="AppAndPasswordSection" colors={colors}>
        <EmployeePlatformSection
          applicationType={props.applicationType}
          assignedAppsMap={props.assignedAppsMap}
          onSelectDeliveryApp={props.onSelectDeliveryApp}
          applicationId={props.applicationId}
          setApplicationId={props.setApplicationId}
          selectedIdentifierInfo={props.selectedIdentifierInfo}
          onOpenIdentifierPicker={props.onOpenIdentifierPicker}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      </ModuleErrorBoundary>
    </ScrollView>
  );
};
