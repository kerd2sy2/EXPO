import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Image,
  Linking,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../../types/delegate';
import { API_BASE_URL } from '../../../../services/api/tokenAndBranchState';
import { ImagePreviewModal } from '../../../../components/modals/common/ImagePreview';
import {
  COMPLAINTS_COPY,
  ComplaintHistoryStep,
  ComplaintTicketItem,
  formatComplaintDate,
  getTicketStatusMeta,
  parseTicketAttachments,
  parseTicketEvents,
} from './complaintTypes';
import { complaintsStyles as styles } from './complaintsStyles';

interface ComplaintDetailModalProps {
  ticket: ComplaintTicketItem | null;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

interface TimelineVisual {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
  isReply?: boolean;
  isPending?: boolean;
}

function getStepVisual(type: string, isDarkMode: boolean, primary: string): TimelineVisual {
  const t = String(type || '').toUpperCase();
  if (t === 'REPLY') {
    return {
      icon: 'checkmark-done-outline',
      color: '#059669',
      bg: isDarkMode ? 'rgba(16, 185, 129, 0.2)' : '#d1fae5',
      isReply: true,
    };
  }
  if (t === 'STATUS') {
    return {
      icon: 'sync-outline',
      color: '#d97706',
      bg: isDarkMode ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
    };
  }
  if (t === 'PENDING') {
    return {
      icon: 'hourglass-outline',
      color: '#d97706',
      bg: isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#fffbeb',
      isPending: true,
    };
  }
  return {
    icon: 'document-text-outline',
    color: primary,
    bg: isDarkMode ? 'rgba(37, 99, 235, 0.2)' : '#dbeafe',
  };
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  ticket,
  onClose,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const copy = COMPLAINTS_COPY[lang] || COMPLAINTS_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const st = ticket ? getTicketStatusMeta(ticket.status, copy) : null;
  const rawEvents = ticket ? parseTicketEvents(ticket) : [];
  const attachments = ticket ? parseTicketAttachments(ticket) : [];
  const hasReply = Boolean(ticket?.resolution && ticket.resolution.trim());
  const statusUpper = String(ticket?.status || '').toUpperCase();
  const showPendingStep = Boolean(
    ticket && !hasReply && (statusUpper === 'OPEN' || statusUpper === 'IN_PROGRESS')
  );

  const timelineSteps: ComplaintHistoryStep[] = showPendingStep
    ? [
        ...rawEvents,
        {
          type: 'PENDING',
          title: copy.noReplyYet,
          at: '',
        },
      ]
    : rawEvents;

  const serverOrigin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  const resolveUrl = (raw: string) =>
    raw.startsWith('http') ? raw : `${serverOrigin}${raw.startsWith('/') ? raw : `/${raw}`}`;
  const isSafeExternalUrl = (candidate: string): boolean => {
    try {
      const parsed = new URL(candidate);
      return parsed.protocol === 'https:' || (__DEV__ && parsed.protocol === 'http:');
    } catch {
      return false;
    }
  };

  const bubbleBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const replyBubbleBg = isDarkMode ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5';
  const replyBubbleBorder = isDarkMode ? 'rgba(16, 185, 129, 0.32)' : '#a7f3d0';

  return (
    <Modal
      visible={Boolean(ticket)}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {ticket && st ? (
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
                borderColor: colors.border,
                overflow: 'hidden',
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

            {/* Compact Header: Complaint Details Title + Type & Ticket Number + Status + Close */}
            <View style={[styles.modalHeaderRow, { flexDirection: rowDir }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign }]}>
                  {copy.complaintTextLabel}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.detailMetaSub, { color: colors.textSecondary, textAlign }]}
                >
                  {`${ticket.subject}  •  #${ticket.ticket_number}`}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                <Text style={[styles.statusBadgeText, { color: st.color }]}>{st.label}</Text>
              </View>
            </View>

            <View style={[styles.detailHeaderDivider, { backgroundColor: colors.border }]} />

            {/* Clean Timeline Only */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
              style={{ maxHeight: 500 }}
              contentContainerStyle={styles.timelineScrollContent}
            >
              {timelineSteps.map((ev, index) => {
                const isLast = index === timelineSteps.length - 1;
                const isCreated = String(ev.type || '').toUpperCase() === 'CREATED' || index === 0;
                const visual = getStepVisual(ev.type, isDarkMode, colors.primary);
                const formattedAt = formatComplaintDate(ev.at, lang);
                const stepDetails =
                  isCreated && ticket.description?.trim()
                    ? ticket.description.trim()
                    : (ev.details || '').trim();
                const showAttachments = isCreated && attachments.length > 0;

                return (
                  <View
                    key={`${ev.type}-${index}`}
                    style={[styles.timelineRow, { flexDirection: rowDir }]}
                  >
                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.timelineIconCircle,
                          {
                            backgroundColor: visual.bg,
                            borderColor: visual.isPending ? visual.color : 'transparent',
                            borderWidth: visual.isPending ? 1 : 0,
                          },
                        ]}
                      >
                        <Ionicons name={visual.icon} size={15} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                      </View>
                      {!isLast && (
                        <View
                          style={[
                            styles.timelineLine,
                            {
                              backgroundColor: isDarkMode
                                ? 'rgba(255,255,255,0.1)'
                                : '#e2e8f0',
                            },
                          ]}
                        />
                      )}
                    </View>

                    <View
                      style={[
                        styles.timelineBody,
                        { paddingBottom: isLast ? 4 : 18 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.timelineStepTitle,
                          {
                            color: visual.isPending
                              ? isDarkMode
                                ? '#fcd34d'
                                : '#b45309'
                              : colors.textPrimary,
                            textAlign,
                          },
                        ]}
                      >
                        {ev.title}
                      </Text>

                      {!!ev.by && (
                        <View style={[styles.timelineMetaRow, { flexDirection: rowDir }]}>
                          <Ionicons
                            name="person-outline"
                            size={12.5}
                            color={visual.isReply ? '#059669' : colors.primary}
                          />
                          <Text
                            style={[
                              styles.timelineActor,
                              {
                                color: visual.isReply ? '#059669' : colors.primary,
                                textAlign,
                              },
                            ]}
                          >
                            {ev.by}
                          </Text>
                        </View>
                      )}

                      {!!formattedAt && (
                        <View style={[styles.timelineMetaRow, { flexDirection: rowDir }]}>
                          <Ionicons
                            name="time-outline"
                            size={12}
                            color={colors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.timelineStepDate,
                              { color: colors.textSecondary, textAlign },
                            ]}
                          >
                            {formattedAt}
                          </Text>
                        </View>
                      )}

                      {(Boolean(stepDetails) || showAttachments) && (
                        <View
                          style={[
                            styles.timelineBubble,
                            {
                              backgroundColor: visual.isReply ? replyBubbleBg : bubbleBg,
                              borderColor: visual.isReply ? replyBubbleBorder : colors.border,
                            },
                          ]}
                        >
                          {!!stepDetails && (
                            <Text
                              style={[
                                styles.timelineStepDetails,
                                { color: colors.textPrimary, textAlign },
                              ]}
                            >
                              {stepDetails}
                            </Text>
                          )}

                          {showAttachments && (
                            <ScrollView
                              horizontal
                              showsHorizontalScrollIndicator={false}
                              contentContainerStyle={[
                                styles.attachList,
                                {
                                  flexDirection: isRTL ? 'row-reverse' : 'row',
                                  marginTop: stepDetails ? 10 : 0,
                                  paddingBottom: 0,
                                },
                              ]}
                            >
                              {attachments.map((att, i) => {
                                const fullUrl = resolveUrl(att.url);
                                return (
                                  <TouchableOpacity
                                    key={`${att.url}-${i}`}
                                    activeOpacity={0.8}
                                    onPress={() => {
                                      if (att.type === 'video') {
                                        if (isSafeExternalUrl(fullUrl)) {
                                          Linking.openURL(fullUrl).catch(() => {});
                                        }
                                      } else {
                                        setPreviewUri(fullUrl);
                                      }
                                    }}
                                    style={[
                                      styles.attachThumbWrap,
                                      { borderColor: colors.border },
                                    ]}
                                  >
                                    {att.type === 'video' ? (
                                      <View style={styles.attachVideoBox}>
                                        <Ionicons name="play-circle" size={24} color="#ffffff" />
                                        <Text style={styles.attachVideoLabel}>
                                          {copy.videoTag}
                                        </Text>
                                      </View>
                                    ) : (
                                      <Image
                                        source={{ uri: fullUrl }}
                                        style={styles.attachThumbImg}
                                        resizeMode="cover"
                                      />
                                    )}
                                  </TouchableOpacity>
                                );
                              })}
                            </ScrollView>
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      ) : null}

      <ImagePreviewModal
        previewPhoto={
          previewUri
            ? {
                url: previewUri,
                title: ticket?.subject || copy.detailModalTitle,
                rotate: false,
              }
            : null
        }
        colors={colors}
        isRTL={isRTL}
        onClose={() => setPreviewUri(null)}
      />
    </Modal>
  );
};
