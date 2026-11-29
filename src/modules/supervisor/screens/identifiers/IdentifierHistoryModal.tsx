import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '@shared/theme';
import { targetApi } from '../../../../services/core/targetApi';
import { formatImageUrl } from '../../../../services/api';
import { IdentifierAssignmentLog, IdentifierSessionLog } from '../../../../types/target';
import { PLATFORM_LOGOS } from '../../modals/edit-employee/helpers';
import { EnrichedIdentifier, formatArabicDayHour } from './identifiersHelpers';

interface IdentifierHistoryModalProps {
  item: EnrichedIdentifier | null;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const IdentifierHistoryModal: React.FC<IdentifierHistoryModalProps> = ({
  item,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [assignments, setAssignments] = useState<IdentifierAssignmentLog[]>([]);
  const [sessions, setSessions] = useState<IdentifierSessionLog[]>([]);
  const [activeTab, setActiveTab] = useState<'custody' | 'sessions'>('custody');

  useEffect(() => {
    if (!item?.code) return;
    let cancelled = false;
    setLoading(true);
    setActiveTab('custody');
    targetApi
      .getIdentifierHistory(item.code, item.platformKey.toUpperCase())
      .then((res) => {
        if (cancelled) return;
        setAssignments(Array.isArray(res?.assignments) ? res.assignments : []);
        setSessions(Array.isArray(res?.sessions) ? res.sessions : []);
      })
      .catch(() => {
        if (!cancelled) {
          setAssignments([]);
          setSessions([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [item?.code, item?.platformKey]);

  if (!item) return null;

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const ownerImg = formatImageUrl(item.imageUrl);
  const platLogo = PLATFORM_LOGOS[item.platformKey];
  const subtleBg = isDarkMode ? 'rgba(255,255,255,0.045)' : '#f8fafc';

  return (
    <Modal visible={Boolean(item)} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 10, 18),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          {/* Compact Header */}
          <View style={[styles.headerRow, { flexDirection: rowDir }]}>
            <View style={{ position: 'relative' }}>
              <View style={[styles.avatar, { backgroundColor: colors.primary + '16' }]}>
                {ownerImg ? (
                  <Image source={{ uri: ownerImg }} style={styles.avatarImg} resizeMode="cover" />
                ) : (
                  <Ionicons name="person" size={20} color={colors.primary} />
                )}
              </View>
              <Image
                source={platLogo}
                style={[styles.platBadge, { borderColor: colors.card }]}
                resizeMode="contain"
              />
            </View>

            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start', gap: 2 }}>
              <Text style={[styles.name, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 7 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>#{item.code}</Text>
                <View
                  style={{
                    paddingHorizontal: 7,
                    paddingVertical: 1.5,
                    borderRadius: 6,
                    backgroundColor: item.isWorkingNow ? '#16a34a1c' : '#64748b1c',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: item.isWorkingNow ? '#16a34a' : colors.textSecondary }}>
                    {item.isWorkingNow ? 'شغال الآن' : item.linkedEmployee ? 'بعهدة مندوب' : 'فاضي'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Compact Segmented Control */}
          <View style={[styles.segmentTrack, { flexDirection: rowDir, backgroundColor: subtleBg, borderColor: colors.border }]}>
            {[
              { key: 'custody' as const, label: `سجل التسليم (${assignments.length})` },
              { key: 'sessions' as const, label: `الشفتات (${sessions.length})` },
            ].map((t) => {
              const active = activeTab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab(t.key)}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text style={[styles.segmentText, { color: active ? '#ffffff' : colors.textSecondary }]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Timeline */}
          {loading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll} contentContainerStyle={{ paddingBottom: 8 }}>
              {activeTab === 'custody' ? (
                assignments.length === 0 ? (
                  <Text style={[styles.empty, { color: colors.textSecondary }]}>
                    لا توجد حركات استلام وتسليم مسجلة بعد
                  </Text>
                ) : (
                  assignments.map((row, idx) => {
                    const isCurrent = !row.ended_at;
                    const isLast = idx === assignments.length - 1;
                    return (
                      <View key={row.id} style={[styles.timelineRow, { flexDirection: rowDir }]}>
                        <View style={styles.railCol}>
                          <View
                            style={[
                              styles.dot,
                              { backgroundColor: isCurrent ? '#16a34a' : colors.textSecondary },
                            ]}
                          />
                          {!isLast && <View style={[styles.line, { backgroundColor: colors.border }]} />}
                        </View>

                        <View
                          style={[
                            styles.entryCard,
                            {
                              backgroundColor: subtleBg,
                              borderColor: isCurrent ? '#16a34a45' : colors.border,
                            },
                          ]}
                        >
                          <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>
                              {row.employee_name || 'مندوب'}
                            </Text>
                            <Text style={{ fontSize: 10.5, fontWeight: '800', color: isCurrent ? '#16a34a' : colors.textSecondary }}>
                              {isCurrent ? 'الحالي' : 'سابق'}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#16a34a', textAlign: alignTxt }}>
                            استلام: {formatArabicDayHour(row.started_at)}
                          </Text>
                          {!!row.ended_at && (
                            <Text style={{ fontSize: 11, fontWeight: '600', color: '#dc2626', textAlign: alignTxt }}>
                              تسليم: {formatArabicDayHour(row.ended_at)}
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })
                )
              ) : sessions.length === 0 ? (
                <Text style={[styles.empty, { color: colors.textSecondary }]}>
                  لا توجد شفتات مسجلة على هذا المعرف
                </Text>
              ) : (
                sessions.map((s) => (
                  <View
                    key={s.id}
                    style={[styles.sessionCard, { backgroundColor: subtleBg, borderColor: colors.border }]}
                  >
                    <View style={{ flexDirection: rowDir, alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>
                        {s.employee_name || 'مندوب'}
                      </Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '900', color: colors.primary }}>
                        {s.orders_count} طلب
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary, textAlign: alignTxt }}>
                      {formatArabicDayHour(s.start_time)}
                      {s.end_time ? `  ←  ${formatArabicDayHour(s.end_time)}` : '  (مفتوح الآن)'}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  sheet: {
    maxHeight: '68%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 44,
    height: 44,
  },
  platBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  name: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  segmentTrack: {
    borderRadius: 11,
    borderWidth: 1,
    padding: 3,
    marginBottom: 12,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '800',
  },
  loaderBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  scroll: {
    maxHeight: 340,
  },
  empty: {
    textAlign: 'center',
    fontSize: 12.5,
    paddingVertical: 28,
  },
  timelineRow: {
    gap: 10,
    marginBottom: 8,
  },
  railCol: {
    width: 14,
    alignItems: 'center',
    paddingTop: 12,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  entryCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  sessionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 8,
    gap: 4,
  },
});
