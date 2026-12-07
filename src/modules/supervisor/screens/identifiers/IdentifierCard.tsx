import React from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { formatImageUrl } from '../../../../services/api';
import { PLATFORM_LOGOS } from '../../modals/edit-employee/helpers';
import { EnrichedIdentifier, formatArabicDayHour } from './identifiersHelpers';

const PLATFORM_SHORT_LABELS: Record<'ninja' | 'keeta' | 'hungerstation', string> = {
  ninja: 'نينجا',
  keeta: 'كيتا',
  hungerstation: 'هنقرستيشن',
};

interface IdentifierCardProps {
  item: EnrichedIdentifier;
  selectedPlatform: 'ninja' | 'keeta' | 'hungerstation' | null;
  unlinking: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onPressHistory: (item: EnrichedIdentifier) => void;
  onPressAssign: (item: EnrichedIdentifier) => void;
  onPressQuickUnlink: (item: EnrichedIdentifier) => void;
}

export const IdentifierCard: React.FC<IdentifierCardProps> = React.memo(({
  item,
  selectedPlatform,
  unlinking,
  colors,
  isDarkMode,
  isRTL,
  onPressHistory,
  onPressAssign,
  onPressQuickUnlink,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const ownerImg = formatImageUrl(item.imageUrl);
  const platColor = item.platformKey === 'ninja' ? '#10b981' : '#ea580c';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const subtleBg = isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8fafc';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: item.isWorkingNow
            ? '#16a34a45'
            : item.isSuspended
            ? '#ef444435'
            : colors.border,
        },
      ]}
    >
      {/* Tappable Header + Info -> Opens History */}
      <TouchableOpacity activeOpacity={0.78} onPress={() => onPressHistory(item)} style={styles.mainTouchable}>
        <View style={[styles.topRow, { flexDirection: rowDir }]}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: `${platColor}16`,
                borderColor: item.isWorkingNow ? '#16a34a' : `${platColor}45`,
              },
            ]}
          >
            {ownerImg ? (
              <ExpoImage
                source={{ uri: ownerImg }}
                style={styles.avatarImg}
                contentFit="cover"
                cachePolicy="memory-disk"
                recyclingKey={ownerImg}
                transition={150}
              />
            ) : (
              <Ionicons name="person" size={20} color={platColor} />
            )}
          </View>

          <View style={[styles.infoCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <View style={[styles.nameRow, { flexDirection: rowDir }]}>
              <Text style={[styles.nameText, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={1}>
                {item.name}
              </Text>
              {!selectedPlatform && (
                <View
                  style={[
                    styles.platChip,
                    {
                      flexDirection: rowDir,
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.07)' : '#f4f4f5',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Image source={PLATFORM_LOGOS[item.platformKey]} style={styles.platLogo} resizeMode="contain" />
                  <Text style={[styles.platChipText, { color: colors.textPrimary }]}>
                    {PLATFORM_SHORT_LABELS[item.platformKey]}
                  </Text>
                </View>
              )}
            </View>

            <View style={[styles.badgesRow, { flexDirection: rowDir }]}>
              {!!item.code && (
                <Text style={[styles.codeText, { color: colors.primary }]}>#{item.code}</Text>
              )}
              {item.isPrimary && !item.isSuspended && (
                <View style={[styles.badge, { backgroundColor: '#16a34a1a' }]}>
                  <Text style={[styles.badgeText, { color: '#16a34a' }]}>رئيسية</Text>
                </View>
              )}
              {item.isWorkingNow ? (
                <View style={[styles.badge, { flexDirection: rowDir, gap: 4, backgroundColor: '#16a34a1e' }]}>
                  <View style={styles.liveDot} />
                  <Text style={[styles.badgeText, { color: '#16a34a' }]}>شغال الآن</Text>
                </View>
              ) : item.isSuspended ? (
                <View style={[styles.badge, { backgroundColor: '#ef44441a' }]}>
                  <Text style={[styles.badgeText, { color: '#ef4444' }]}>
                    {item.platformKey === 'keeta' ? 'مقيّد' : 'موقوف'}
                  </Text>
                </View>
              ) : (
                <View style={[styles.badge, { backgroundColor: '#0284c718' }]}>
                  <Text style={[styles.badgeText, { color: '#0284c7' }]}>مش شغال</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Holder Details Strip */}
        <View style={[styles.holderBox, { backgroundColor: subtleBg }]}>
          {item.linkedEmployeeName ? (
            <>
              <View style={[styles.holderTopRow, { flexDirection: rowDir }]}>
                <View style={[styles.holderNameGroup, { flexDirection: rowDir }]}>
                  <Ionicons name="person-outline" size={14} color={colors.primary} />
                  <Text style={[styles.holderName, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={1}>
                    {item.linkedEmployeeName}
                  </Text>
                </View>
                {!!item.linkedEmployee?.key_number && (
                  <View style={[styles.keyPill, { flexDirection: rowDir }]}>
                    <Ionicons name="key" size={10.5} color="#d97706" />
                    <Text style={styles.keyPillText}>{item.linkedEmployee.key_number}</Text>
                  </View>
                )}
              </View>
              <View style={[styles.holderBottomRow, { flexDirection: rowDir }]}>
                <View style={[styles.timeGroup, { flexDirection: rowDir }]}>
                  <Ionicons name="time-outline" size={12.5} color={colors.textSecondary} />
                  <Text style={[styles.timeText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.currentAssignedAt ? `استلمه: ${formatArabicDayHour(item.currentAssignedAt)}` : 'اضغط لعرض السجل'}
                  </Text>
                </View>
                <Text style={[styles.historyLink, { color: colors.primary }]}>السجل ›</Text>
              </View>
            </>
          ) : (
            <View style={[styles.holderBottomRow, { flexDirection: rowDir }]}>
              <Text style={[styles.unlinkedText, { color: item.isSuspended ? '#ef4444' : '#d97706' }]} numberOfLines={1}>
                {item.isSuspended ? 'حساب موقوف غير مستخدم' : 'فاضي — متاح للتسليم'}
              </Text>
              <Text style={[styles.historyLink, { color: colors.primary }]}>السجل ›</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>

      {/* Dedicated Smooth Action Bar */}
      {!item.isSuspended && (
        <View style={[styles.actionsBar, { flexDirection: rowDir, borderTopColor: colors.border }]}>
          {item.linkedEmployeeName ? (
            <>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={unlinking}
                onPress={() => onPressAssign(item)}
                style={[
                  styles.actionBtn,
                  {
                    flexDirection: rowDir,
                    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                  },
                ]}
              >
                <Ionicons name="swap-horizontal-outline" size={15} color={iconInk} />
                <Text style={[styles.actionBtnText, { color: iconInk }]}>تغيير المندوب</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                disabled={unlinking}
                onPress={() => onPressQuickUnlink(item)}
                style={[
                  styles.actionBtn,
                  {
                    flexDirection: rowDir,
                    backgroundColor: isDarkMode ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                  },
                ]}
              >
                {unlinking ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <Ionicons name="unlink-outline" size={15} color="#ef4444" />
                )}
                <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>فك الربط</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => onPressAssign(item)}
              style={[
                styles.actionBtn,
                {
                  flexDirection: rowDir,
                  backgroundColor: isDarkMode ? 'rgba(234,88,12,0.16)' : '#fff7ed',
                },
              ]}
            >
              <Ionicons name="person-add-outline" size={15} color="#ea580c" />
              <Text style={[styles.actionBtnText, { color: '#ea580c' }]}>تسليم وربط بمندوب</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, marginBottom: 10, overflow: 'hidden' },
  mainTouchable: { padding: 12, gap: 9 },
  topRow: { alignItems: 'center', gap: 11 },
  avatarBox: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 44, height: 44 },
  infoCol: { flex: 1, gap: 4 },
  nameRow: { alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 },
  nameText: { flex: 1, fontSize: 14, fontWeight: '800' },
  platChip: { alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 8, borderWidth: 1 },
  platLogo: { width: 14, height: 14, borderRadius: 4 },
  platChipText: { fontSize: 10.5, fontWeight: '800' },
  badgesRow: { flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  codeText: { fontSize: 11.5, fontWeight: '800' },
  badge: { alignItems: 'center', paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#16a34a' },
  holderBox: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, gap: 4 },
  holderTopRow: { alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  holderNameGroup: { alignItems: 'center', gap: 6, flex: 1 },
  holderName: { fontSize: 12.5, fontWeight: '800', flex: 1 },
  keyPill: { alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 6, backgroundColor: '#f59e0b18' },
  keyPillText: { fontSize: 10.5, fontWeight: '800', color: '#d97706' },
  holderBottomRow: { alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  timeGroup: { alignItems: 'center', gap: 4, flex: 1 },
  timeText: { fontSize: 11, fontWeight: '600' },
  unlinkedText: { fontSize: 11.5, fontWeight: '700', flex: 1 },
  historyLink: { fontSize: 11, fontWeight: '800' },
  actionsBar: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10, paddingVertical: 8, gap: 8 },
  actionBtn: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionBtnText: { fontSize: 12, fontWeight: '800' },
});
