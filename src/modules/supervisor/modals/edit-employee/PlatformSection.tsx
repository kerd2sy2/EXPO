import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { formatImageUrl } from '../../../../services/api';
import { DELIVERY_APPS, PLATFORM_LOGOS } from './helpers';
import { editEmployeeStyles as styles } from './styles';

interface EmployeePlatformSectionProps {
  applicationType: string;
  assignedAppsMap?: Partial<Record<'keeta' | 'ninja' | 'hungerstation', string>>;
  onSelectDeliveryApp: (key: string) => void;
  applicationId: string;
  setApplicationId: (v: string) => void;
  selectedIdentifierInfo?: { name: string; code: string; imageUrl?: string } | null;
  onOpenIdentifierPicker: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

/** Platform logo cards (with linked status indicator) + selected identifier owner photo & Arabic name picker. */
export const EmployeePlatformSection: React.FC<EmployeePlatformSectionProps> = ({
  applicationType,
  assignedAppsMap = {},
  onSelectDeliveryApp,
  applicationId,
  setApplicationId,
  selectedIdentifierInfo,
  onOpenIdentifierPicker,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const inputBg = isDarkMode ? '#1e293b' : '#f8fafc';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const ownerImg = formatImageUrl(selectedIdentifierInfo?.imageUrl);
  const currentAppMeta = DELIVERY_APPS.find((a) => a.key === applicationType.toLowerCase());
  const isLinkedCurrent = Boolean(applicationId.trim());
  const linkedCount = Object.values(assignedAppsMap).filter((v) => Boolean(v && v.trim())).length;

  return (
    <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.cardTitleRow, { flexDirection: rowDir, justifyContent: 'space-between' }]}>
        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
          <View style={[styles.cardIconWrap, { backgroundColor: '#10b98118' }]}>
            <Ionicons name="apps-outline" size={18} color="#10b981" />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>منصات التوصيل والمعرفات</Text>
        </View>
        {linkedCount > 0 && (
          <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#10b98118' }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#10b981' }}>
              مربوط بـ {linkedCount} {linkedCount === 1 ? 'منصة' : 'منصات'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>
          اضغط على المنصة لعرض أو ربط المعرف
        </Text>
        <View style={{ flexDirection: rowDir, gap: 10 }}>
          {DELIVERY_APPS.map((app) => {
            const selected = applicationType.toLowerCase() === app.key;
            const hasLinkedId = Boolean(assignedAppsMap[app.key]?.trim());
            return (
              <TouchableOpacity
                key={app.key}
                onPress={() => onSelectDeliveryApp(app.key)}
                style={{
                  flex: 1,
                  height: 58,
                  borderRadius: 14,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? app.color : hasLinkedId ? '#10b98160' : colors.border,
                  backgroundColor: selected ? app.color + '16' : inputBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                activeOpacity={0.75}
              >
                <Image
                  source={PLATFORM_LOGOS[app.key]}
                  style={{ width: 42, height: 42, borderRadius: 11 }}
                  resizeMode="contain"
                />
                {hasLinkedId && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 5,
                      right: 5,
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: '#10b981',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="checkmark" size={12} color="#ffffff" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.inputGroup, { marginBottom: 0 }]}>
        <View style={[styles.labelWithAction, { flexDirection: rowDir }]}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            {isLinkedCurrent
              ? `معرف ${currentAppMeta?.label || ''} المربوط`
              : `حالة الربط في ${currentAppMeta?.label || ''}`}
          </Text>
          {isLinkedCurrent ? (
            <TouchableOpacity onPress={() => setApplicationId('')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
              <Text style={{ fontSize: 11, color: '#ef4444', fontWeight: '700' }}>إلغاء الربط</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.selectorTriggerBtn,
            {
              height: isLinkedCurrent ? 58 : 50,
              backgroundColor: isLinkedCurrent ? '#10b9810c' : inputBg,
              borderColor: isLinkedCurrent ? '#10b981' : colors.border,
              flexDirection: rowDir,
            },
          ]}
          onPress={onOpenIdentifierPicker}
          activeOpacity={0.75}
        >
          <View style={[styles.selectorTriggerContent, { flexDirection: rowDir }]}>
            {isLinkedCurrent && ownerImg ? (
              <Image
                source={{ uri: ownerImg }}
                style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: '#10b98155' }}
                resizeMode="cover"
              />
            ) : (
              <Ionicons
                name={isLinkedCurrent ? 'checkmark-circle-outline' : 'link-outline'}
                size={20}
                color={isLinkedCurrent ? '#10b981' : colors.textSecondary}
              />
            )}

            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text
                style={{
                  fontSize: 13.5,
                  color: isLinkedCurrent ? colors.textPrimary : colors.textSecondary,
                  fontWeight: isLinkedCurrent ? '800' : '600',
                }}
                numberOfLines={1}
              >
                {isLinkedCurrent
                  ? selectedIdentifierInfo?.name || applicationId
                  : `غير مربوط بيوزر في ${currentAppMeta?.label || ''}`}
              </Text>
              {isLinkedCurrent && selectedIdentifierInfo?.code ? (
                <Text style={{ fontSize: 11, color: colors.textSecondary, fontWeight: '600', marginTop: 1 }}>
                  #{selectedIdentifierInfo.code}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={[styles.selectorTriggerBadge, { backgroundColor: '#10b98120' }]}>
            <Text style={[styles.selectorTriggerBadgeText, { color: '#10b981' }]}>
              {isLinkedCurrent ? 'تغيير' : 'ربط يوزر'}
            </Text>
            <Ionicons name={isLinkedCurrent ? 'swap-horizontal' : 'add'} size={13} color="#10b981" />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};
