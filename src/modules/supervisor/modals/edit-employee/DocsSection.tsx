import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { formatImageUrl } from '../../../../services/api';

interface EmployeeDocsSectionProps {
  iqamaExpirationDate: string;
  setIqamaExpirationDate: (v: string) => void;
  licenseExpirationDate: string;
  setLicenseExpirationDate: (v: string) => void;
  nationalIdImage: string;
  drivingLicenseImage: string;
  scanningDoc: 'iqama' | 'license' | 'personal' | null;
  onPickDoc: (kind: 'iqama' | 'license', fromCamera: boolean) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const EmployeeDocsSection: React.FC<EmployeeDocsSectionProps> = React.memo(({
  iqamaExpirationDate,
  setIqamaExpirationDate,
  licenseExpirationDate,
  setLicenseExpirationDate,
  nationalIdImage,
  drivingLicenseImage,
  scanningDoc,
  onPickDoc,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const inputBg = isDarkMode ? '#1e293b' : '#f8fafc';
  const inputStyle = [
    styles.input,
    { backgroundColor: inputBg, borderColor: colors.border, color: colors.textPrimary, textAlign: alignTxt as 'right' | 'left' },
  ];

  const iqamaPreview = formatImageUrl(nationalIdImage);
  const licensePreview = formatImageUrl(drivingLicenseImage);

  const renderDocUploadCard = (
    kind: 'iqama' | 'license',
    label: string,
    previewUrl: string | null
  ) => {
    const busy = scanningDoc === kind;
    return (
      <View style={[styles.docCard, { backgroundColor: inputBg, borderColor: colors.border }]}>
        <View style={[styles.docHeader, { flexDirection: rowDir }]}>
          <Text style={[styles.docLabel, { color: colors.textPrimary }]}>{label}</Text>
          {busy ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <View style={{ flexDirection: rowDir, gap: 6 }}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onPickDoc(kind, true)}
                style={[styles.docActionBtn, { backgroundColor: colors.primary + '16', borderColor: colors.primary + '40' }]}
              >
                <Ionicons name="camera-outline" size={16} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onPickDoc(kind, false)}
                style={[styles.docActionBtn, { backgroundColor: colors.primary + '16', borderColor: colors.primary + '40' }]}
              >
                <Ionicons name="images-outline" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          )}
        </View>
        {previewUrl ? (
          <Image source={{ uri: previewUrl }} style={styles.docThumb} resizeMode="cover" />
        ) : (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onPickDoc(kind, false)}
            style={[styles.docEmptyTap, { borderColor: colors.border }]}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.docEmptyText, { color: colors.textSecondary }]}>
              إضافة {label} (تقرأ التاريخ تلقائياً)
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.wrap}>
      <View style={[styles.dualRow, { flexDirection: rowDir }]}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={[styles.label, { color: colors.textSecondary, textAlign: alignTxt }]}>
            انتهاء الإقامة (تلقائي)
          </Text>
          <TextInput
            style={inputStyle}
            value={iqamaExpirationDate}
            onChangeText={setIqamaExpirationDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textSecondary}
          />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={[styles.label, { color: colors.textSecondary, textAlign: alignTxt }]}>
            انتهاء الرخصة (تلقائي)
          </Text>
          <TextInput
            style={inputStyle}
            value={licenseExpirationDate}
            onChangeText={setLicenseExpirationDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textSecondary}
          />
        </View>
      </View>

      <View style={[styles.dualRow, { flexDirection: rowDir }]}>
        {renderDocUploadCard('iqama', 'صورة الإقامة', iqamaPreview)}
        {renderDocUploadCard('license', 'صورة الرخصة', licensePreview)}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  dualRow: { gap: 10 },
  label: { fontSize: 12, fontWeight: '700' },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '700',
  },
  docCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  docHeader: { alignItems: 'center', justifyContent: 'space-between' },
  docLabel: { fontSize: 12, fontWeight: '800' },
  docActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docThumb: { width: '100%', height: 78, borderRadius: 10 },
  docEmptyTap: {
    height: 78,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 4,
  },
  docEmptyText: { fontSize: 10.5, fontWeight: '700', textAlign: 'center' },
});
