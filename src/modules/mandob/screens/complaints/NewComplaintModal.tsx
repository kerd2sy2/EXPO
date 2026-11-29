import React, { useState, useEffect } from 'react';
import {
  View, Text, Modal, TouchableOpacity, Pressable, TextInput, ActivityIndicator,
  ScrollView, Keyboard, KeyboardEvent, Platform, Image, Dimensions, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import { apiRequest } from '../../../../services/api';
import { API_BASE_URL, getStoredToken, loadStoredToken } from '../../../../services/api/tokenAndBranchState';
import {
  COMPLAINT_PROBLEM_OPTIONS,
  COMPLAINTS_COPY,
  ComplaintAttachment,
  ComplaintProblemKey,
  formatRemainingCooldown,
} from './complaintTypes';
import { complaintsStyles as styles } from './complaintsStyles';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

interface LocalAttachment {
  uri: string;
  type: 'image' | 'video';
}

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

async function uploadTicketAttachment(item: LocalAttachment): Promise<ComplaintAttachment> {
  const token = getStoredToken() || (await loadStoredToken());
  const uploadUrl = `${API_BASE_URL}/tickets/upload-attachment`;

  if (Platform.OS !== 'web' && typeof FileSystem.uploadAsync === 'function') {
    const res = await FileSystem.uploadAsync(uploadUrl, item.uri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'file',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    let data: any = {};
    try {
      data = JSON.parse(res.body || '{}');
    } catch {}
    if (res.status >= 200 && res.status < 300 && data?.url) {
      return { url: data.url, type: data.type === 'video' ? 'video' : item.type };
    }
    throw new Error(data?.error || 'فشل رفع المرفق');
  }

  const formData = new FormData();
  const filename = item.uri.split('/').pop() || `attachment_${Date.now()}.${item.type === 'video' ? 'mp4' : 'jpg'}`;
  const mime = item.type === 'video' ? 'video/mp4' : 'image/jpeg';
  formData.append('file', { uri: item.uri, name: filename, type: mime } as any);
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data?.url) throw new Error(data?.error || 'فشل رفع المرفق');
  return { url: data.url, type: data.type === 'video' ? 'video' : item.type };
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
  const isCooldownActive = remainingCooldownMs > 0;

  const [selectedProblem, setSelectedProblem] = useState<ComplaintProblemKey | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      setDropdownOpen(false);
      return;
    }
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      const rawH = e?.endCoordinates?.height || 0;
      const screenH = Dimensions.get('screen').height;
      const screenY = e?.endCoordinates?.screenY || 0;
      const fromScreenY = screenY > 0 && screenY < screenH ? screenH - screenY : 0;
      setKeyboardHeight(Math.max(rawH, fromScreenY));
    });
    const subHide = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    setSelectedProblem(null);
    setDropdownOpen(false);
    setDetails('');
    setAttachments([]);
    setErrorMsg('');
    onClose();
  };

  const handlePickMedia = async () => {
    if (submitting || attachments.length >= 4) return;
    Keyboard.dismiss();
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        selectionLimit: Math.max(1, 4 - attachments.length),
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;
      const picked: LocalAttachment[] = result.assets.map((a) => ({ uri: a.uri, type: a.type === 'video' ? 'video' : 'image' }));
      setAttachments((prev) => [...prev, ...picked].slice(0, 4));
      if (errorMsg) setErrorMsg('');
    } catch {}
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (isCooldownActive || submitting) return;
    if (!selectedProblem) {
      setErrorMsg(copy.emptyIssueErr);
      return;
    }
    const trimmed = details.trim();
    if (!trimmed) {
      setErrorMsg(copy.emptyDetailsErr);
      return;
    }
    const opt = COMPLAINT_PROBLEM_OPTIONS.find((o) => o.key === selectedProblem);
    if (!opt) return;

    Keyboard.dismiss();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const uploaded: ComplaintAttachment[] = [];
      if (attachments.length > 0) {
        setUploadingMedia(true);
        for (const item of attachments) {
          const res = await uploadTicketAttachment(item);
          uploaded.push(res);
        }
        setUploadingMedia(false);
      }

      const created: any = await apiRequest('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: employee.id,
          branch_id: employee.branch_id || undefined,
          subject: opt.subjectAr,
          category: opt.backendCategory,
          priority: selectedProblem === 'SALARY' || selectedProblem === 'ORDER_DEDUCTION' ? 'HIGH' : 'MEDIUM',
          description: trimmed,
          attachments: uploaded.length > 0 ? JSON.stringify(uploaded) : '',
        }),
        timeoutMs: 15000,
      });
      const tNum = created?.ticket_number || 'TCK';
      setSelectedProblem(null);
      setDropdownOpen(false);
      setDetails('');
      setAttachments([]);
      onCreated(tNum);
    } catch (err: any) {
      const serverMsg = err?.message || '';
      setErrorMsg(serverMsg || copy.submitFailErr);
    } finally {
      setUploadingMedia(false);
      setSubmitting(false);
    }
  };

  const selectedOpt = COMPLAINT_PROBLEM_OPTIONS.find((o) => o.key === selectedProblem) || null;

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
                {/* Compact Optional Media Attach Button Above Dropdown */}
                <View style={[styles.attachTopRow, { flexDirection: rowDir }]}>
                  <Text style={[styles.sectionLabel, { color: colors.textPrimary, textAlign, marginBottom: 0 }]}>
                    {copy.selectIssueLabel}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={submitting || attachments.length >= 4}
                    onPress={handlePickMedia}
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
                          onPress={() => handleRemoveAttachment(idx)}
                          style={styles.attachRemoveBtn}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Ionicons name="close" size={12} color="#ffffff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                )}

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
