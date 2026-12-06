import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { COMPLAINTS_COPY } from './complaintTypes';
import { complaintsStyles as styles } from './complaintsStyles';
import { LocalAttachment } from './useNewComplaintForm';

type ComplaintsCopyType = (typeof COMPLAINTS_COPY)['ar'];

interface ComplaintAttachmentsSectionProps {
  attachments: LocalAttachment[];
  submitting: boolean;
  onPickMedia: () => void;
  onRemoveAttachment: (idx: number) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  copy: ComplaintsCopyType;
}

export const ComplaintAttachmentsSection: React.FC<ComplaintAttachmentsSectionProps> = React.memo(({
  attachments,
  submitting,
  onPickMedia,
  onRemoveAttachment,
  colors,
  isDarkMode,
  isRTL,
  copy,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  return (
    <>
      {/* Compact Optional Media Attach Button Above Dropdown */}
      <View style={[styles.attachTopRow, { flexDirection: rowDir }]}>
        <Text style={[styles.sectionLabel, { color: colors.textPrimary, textAlign, marginBottom: 0 }]}>
          {copy.selectIssueLabel}
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          disabled={submitting || attachments.length >= 4}
          onPress={onPickMedia}
          style={[
            styles.attachCompactChip,
            {
              flexDirection: rowDir,
              backgroundColor: isDarkMode ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed',
              borderColor: isDarkMode ? 'rgba(249, 115, 22, 0.35)' : '#fed7aa',
              opacity: attachments.length >= 4 ? 0.5 : 1,
            },
          ]}
        >
          <Ionicons name="attach" size={15} color={isDarkMode ? '#f5f5f5' : '#212121'} />
          <Text style={[styles.attachCompactChipText, { color: colors.primary }]}>
            {copy.addMediaBtn}{attachments.length > 0 ? ` (${attachments.length}/4)` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {attachments.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.attachList,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {attachments.map((item, idx) => (
            <View
              key={`${item.uri}-${idx}`}
              style={[styles.attachThumbWrap, { borderColor: colors.border }]}
            >
              {item.type === 'video' ? (
                <View style={styles.attachVideoBox}>
                  <Ionicons name="videocam" size={20} color="#ffffff" />
                  <Text style={styles.attachVideoLabel}>{copy.videoTag}</Text>
                </View>
              ) : (
                <Image source={{ uri: item.uri }} style={styles.attachThumbImg} resizeMode="cover" />
              )}
              <TouchableOpacity
                onPress={() => onRemoveAttachment(idx)}
                style={styles.attachRemoveBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="close" size={12} color="#ffffff" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </>
  );
});
