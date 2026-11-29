import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  DeviceEventEmitter,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import { apiRequest } from '../../../../services/api';
import {
  COMPLAINTS_COPY,
  ComplaintTicketItem,
  formatComplaintDate,
  getTicketStatusMeta,
} from './complaintTypes';
import { NewComplaintModal } from './NewComplaintModal';
import { ComplaintDetailModal } from './ComplaintDetailModal';
import { complaintsStyles as styles } from './complaintsStyles';

const COOLDOWN_MS = 24 * 60 * 60 * 1000;

interface ComplaintsScreenProps {
  employee: EmployeeProfile;
  topOffset: number;
  keyboardOffset?: number;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

export const ComplaintsScreen: React.FC<ComplaintsScreenProps> = React.memo(({
  employee,
  topOffset,
  onScroll,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const copy = COMPLAINTS_COPY[lang] || COMPLAINTS_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const [tickets, setTickets] = useState<ComplaintTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<ComplaintTicketItem | null>(null);
  const [successTicketNum, setSuccessTicketNum] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchTickets = useCallback(async (isPull = false) => {
    if (!employee?.id) {
      setLoading(false);
      return;
    }
    if (isPull) setRefreshing(true);
    else setLoading(true);

    try {
      const res: any = await apiRequest(`/tickets?employee_id=${encodeURIComponent(employee.id)}&limit=50`, {
        method: 'GET',
        timeoutMs: 10000,
      });
      const list: ComplaintTicketItem[] = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      const generalOnly = list.filter(
        (item) => !item.violation_id && !String(item.subject || '').includes('اعتراض على خصم')
      );
      setTickets(generalOnly);
      setNowMs(Date.now());
    } catch {
      // keep existing state on network hiccup
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employee?.id]);

  useEffect(() => {
    fetchTickets(false);
  }, [fetchTickets]);

  // Listen to header (+) button
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_NEW_COMPLAINT', () => {
      setNowMs(Date.now());
      setShowNewModal(true);
    });
    return () => sub.remove();
  }, []);

  const remainingCooldownMs = useMemo(() => {
    if (!tickets.length) return 0;
    const latestCreated = tickets.reduce((maxTs, item) => {
      const ts = item?.created_at ? new Date(item.created_at).getTime() : 0;
      return !isNaN(ts) && ts > maxTs ? ts : maxTs;
    }, 0);
    if (!latestCreated) return 0;
    const diff = latestCreated + COOLDOWN_MS - nowMs;
    return diff > 0 ? diff : 0;
  }, [tickets, nowMs]);

  useEffect(() => {
    if (remainingCooldownMs <= 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [remainingCooldownMs]);

  const handleCreated = async (ticketNumber: string) => {
    setShowNewModal(false);
    setSuccessTicketNum(ticketNumber);
    await fetchTickets(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent', paddingTop: topOffset }}>
      <ScrollView
        style={[styles.scrollView, { backgroundColor: 'transparent' }]}
        contentContainerStyle={[styles.scrollContent, { paddingTop: 12 }]}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchTickets(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {successTicketNum && (
          <View
            style={[
              styles.successBanner,
              {
                flexDirection: rowDir,
                backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
                borderColor: isDarkMode ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={20} color="#10b981" />
            <Text style={[styles.successText, { color: isDarkMode ? '#6ee7b7' : '#047857', textAlign }]}>
              {`${copy.successTitle} (#${successTicketNum})`}
            </Text>
          </View>
        )}

        {loading && tickets.length === 0 ? (
          <View style={styles.emptyFullWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : tickets.length === 0 ? (
          <View style={styles.emptyFullWrap}>
            <LottieView
              source={require('../../../../../assets/animations/lottie/empty_invoices.lottie')}
              autoPlay
              loop
              style={styles.emptyLottie}
            />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{copy.emptyTitle}</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{copy.emptySub}</Text>
          </View>
        ) : (
          tickets.map((ticket) => {
            const st = getTicketStatusMeta(ticket.status, copy);
            const hasReply = Boolean(ticket.resolution && ticket.resolution.trim());
            const replier = (ticket.replied_by_name || '').trim() || 'الإدارة';
            return (
              <TouchableOpacity
                key={ticket.id}
                activeOpacity={0.75}
                onPress={() => setSelectedTicket(ticket)}
                style={[styles.ticketCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.ticketTopRow, { flexDirection: rowDir }]}>
                  <Text style={[styles.ticketSubject, { color: colors.textPrimary, textAlign }]}>
                    {ticket.subject}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>

                <Text style={[styles.ticketNumber, { color: colors.primary, textAlign }]}>
                  #{ticket.ticket_number}
                </Text>

                <Text
                  style={[styles.ticketDesc, { color: colors.textSecondary, textAlign }]}
                  numberOfLines={2}
                >
                  {ticket.description}
                </Text>

                <View style={[styles.ticketFooterRow, { flexDirection: rowDir }]}>
                  <Text style={[styles.ticketDate, { color: colors.textSecondary }]}>
                    {formatComplaintDate(ticket.created_at, lang)}
                  </Text>
                  {hasReply && (
                    <View
                      style={[
                        styles.repliedChip,
                        {
                          flexDirection: rowDir,
                          backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5',
                        },
                      ]}
                    >
                      <Ionicons name="checkmark-done" size={14} color="#059669" />
                      <Text style={styles.repliedChipText}>
                        {`${copy.repliedChipPrefix} ${replier}`}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <NewComplaintModal
        visible={showNewModal}
        employee={employee}
        remainingCooldownMs={remainingCooldownMs}
        onCreated={handleCreated}
        onClose={() => setShowNewModal(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />

      <ComplaintDetailModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
    </View>
  );
});
