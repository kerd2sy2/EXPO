import React from 'react';
import {
  View, Text, Modal, TouchableOpacity, Pressable, TextInput, ActivityIndicator,
  ScrollView, Keyboard, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import {
  COMPLAINT_PROBLEM_OPTIONS,
  COMPLAINTS_COPY,
  formatRemainingCooldown,
} from './complaintTypes';
import { complaintsStyles as styles } from './complaintsStyles';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';
import { useNewComplaintForm } from './useNewComplaintForm';
import { ComplaintAttachmentsSection } from './ComplaintAttachmentsSection';

interface NewComplaintModalProps {
  visible: boolean;
  employee: EmployeeProfile;
  remainingCooldownMs: number;
  onCreated: (ticketNumber: string) => void;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

export const NewComplaintModal: React.FC<NewComplaintModalProps> = ({
  visible,
  employee,
  remainingCooldownMs,
  onCreated,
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

  const {
    isCooldownActive,
    selectedProblem,
    setSelectedProblem,
    dropdownOpen,
    setDropdownOpen,
    details,
    setDetails,
    attachments,
    uploadingMedia,
    submitting,
    errorMsg,
    setErrorMsg,
    keyboardHeight,
    selectedOpt,
    handleClose,
    handlePickMedia,
    handleRemoveAttachment,
    handleSubmit,
  } = useNewComplaintForm({
    visible,
    employee,
    remainingCooldownMs,
    onCreated,
    onClose,
    copy,
  });

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              overflow: 'hidden',
              maxHeight: keyboardHeight > 0 ? '94%' : '88%',
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 20 : Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
          <View style={[styles.modalHeaderRow, { flexDirection: rowDir }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign, flex: 1 }]}>{copy.newComplaintTitle}</Text>
          </View>

          <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {isCooldownActive ? (
              <View
                style={[
                  styles.cooldownBanner,
                  {
                    flexDirection: rowDir,
                    backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb',
                    borderColor: isDarkMode ? 'rgba(245, 158, 11, 0.35)' : '#fde68a',
                  },
                ]}
              >
                <View
                  style={[
                    styles.cooldownIconWrap,
                    { backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7' },
                  ]}
                >
                  <Ionicons name="time-outline" size={22} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                </View>
                <View style={styles.cooldownTextWrap}>
                  <Text style={[styles.cooldownTitle, { color: isDarkMode ? '#fcd34d' : '#92400e', textAlign }]}>
                    {copy.cooldownTitle}
                  </Text>
                  <Text style={[styles.cooldownSub, { color: isDarkMode ? '#fde68a' : '#b45309', textAlign }]}>
                    {`${copy.cooldownDesc} ${formatRemainingCooldown(remainingCooldownMs, copy)}`}
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <ComplaintAttachmentsSection
                  attachments={attachments}
                  submitting={submitting}
                  onPickMedia={handlePickMedia}
                  onRemoveAttachment={handleRemoveAttachment}
                  colors={colors}
                  isDarkMode={isDarkMode}
                  isRTL={isRTL}
                  copy={copy}
                />

                {/* Dropdown Trigger */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={submitting}
                  onPress={() => {
                    Keyboard.dismiss();
                    setDropdownOpen((prev) => !prev);
                  }}
                  style={[
                    styles.dropdownTrigger,
                    {
                      flexDirection: rowDir,
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                      borderColor: dropdownOpen || selectedOpt ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View style={[styles.dropdownValueWrap, { flexDirection: rowDir }]}>
                    {selectedOpt && (
                      <View style={[styles.dropdownIconBadge, { backgroundColor: colors.primary }]}>
                        <Ionicons name={selectedOpt.icon} size={16} color="#ffffff" />
                      </View>
                    )}
                    <Text
                      style={[
                        styles.dropdownValueText,
                        {
                          color: selectedOpt ? colors.textPrimary : colors.textSecondary,
                          textAlign,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedOpt ? selectedOpt.labels[lang] || selectedOpt.labels.ar : copy.selectIssuePlaceholder}
                    </Text>
                  </View>
                  <Ionicons
                    name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={19}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {/* Dropdown Options List */}
                {dropdownOpen && (
                  <View
                    style={[
                      styles.dropdownMenu,
                      {
                        backgroundColor: isDarkMode ? colors.card : '#ffffff',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {COMPLAINT_PROBLEM_OPTIONS.map((opt, idx) => {
                      const isSelected = selectedProblem === opt.key;
                      const isLast = idx === COMPLAINT_PROBLEM_OPTIONS.length - 1;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          activeOpacity={0.75}
                          onPress={() => {
                            setSelectedProblem(opt.key);
                            setDropdownOpen(false);
                            setErrorMsg('');
                          }}
                          style={[
                            styles.dropdownOptionRow,
                            {
                              flexDirection: rowDir,
                              backgroundColor: isSelected
                                ? isDarkMode
                                  ? 'rgba(249, 115, 22, 0.16)'
                                  : '#fff7ed'
                                : 'transparent',
                              borderBottomWidth: isLast ? 0 : 1,
                              borderBottomColor: colors.border,
                            },
                          ]}
                        >
                          <View style={[styles.dropdownValueWrap, { flexDirection: rowDir }]}>
                            <View
                              style={[
                                styles.dropdownIconBadge,
                                {
                                  backgroundColor: isSelected
                                    ? colors.primary
                                    : isDarkMode
                                      ? 'rgba(255,255,255,0.08)'
                                      : '#e2e8f0',
                                },
                              ]}
                            >
                              <Ionicons
                                name={opt.icon}
                                size={16}
                                color={isSelected ? '#ffffff' : colors.textSecondary}
                              />
                            </View>
                            <Text
                              style={[
                                styles.dropdownOptionText,
                                { color: isSelected ? colors.primary : colors.textPrimary, textAlign },
                              ]}
                            >
                              {opt.labels[lang] || opt.labels.ar}
                            </Text>
                          </View>
                          {isSelected && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <Text style={[styles.sectionLabel, { color: colors.textPrimary, textAlign, marginTop: 14 }]}>
                  {copy.detailsLabel}
                </Text>
                <TextInput
                  value={details}
                  onChangeText={(txt) => {
                    setDetails(txt);
                    if (errorMsg) setErrorMsg('');
                  }}
                  editable={!submitting}
                  multiline
                  placeholder={copy.detailsPlaceholder}
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.detailsInput,
                    {
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                      borderColor: colors.border,
                      color: colors.textPrimary,
                      textAlign,
                    },
                  ]}
                />

                {!!errorMsg && <Text style={[styles.errorText, { textAlign }]}>{errorMsg}</Text>}
              </>
            )}
          </ScrollView>

          {!isCooldownActive && (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={submitting}
              onPress={handleSubmit}
              style={[styles.submitBtn, AAMS_BUTTON_GRADIENT]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="send" size={17} color="#ffffff" />
              )}
              <Text style={styles.submitBtnText}>
                {uploadingMedia ? copy.uploadingMediaBtn : submitting ? copy.submittingBtn : copy.submitBtn}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};
