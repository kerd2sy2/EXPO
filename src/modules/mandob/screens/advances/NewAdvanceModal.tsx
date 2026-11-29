import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Keyboard,
  KeyboardEvent,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../../types/delegate';
import { apiRequest } from '../../../../services/api';
import { API_BASE_URL, getStoredToken, loadStoredToken } from '../../../../services/api/tokenAndBranchState';
import { ADVANCES_COPY, ADVANCE_STEP_COPY as STEP_COPY, MONTHLY_ADVANCE_LIMIT } from './advanceTypes';
import { advancesStyles as styles } from './advancesStyles';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

const PERSONAL_DENOMINATIONS = [50, 100, 200, 300] as const;

type ModalStep = 'choose' | 'personal' | 'internet';

interface NewAdvanceModalProps {
  visible: boolean;
  remainingThisMonth: number;
  internetUsedThisMonth?: boolean;
  expectedSalary?: number;
  onCreated: () => void;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

async function uploadInternetScreenshot(localUri: string): Promise<string> {
  const token = getStoredToken() || (await loadStoredToken());
  const uploadUrl = `${API_BASE_URL}/upload`;
  if (Platform.OS !== 'web' && typeof FileSystem.uploadAsync === 'function') {
    const res = await FileSystem.uploadAsync(uploadUrl, localUri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'image',
      parameters: { category: 'investigation' },
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    let data: any = {};
    try {
      data = JSON.parse(res.body || '{}');
    } catch {}
    if (res.status >= 200 && res.status < 300 && (data?.url || data?.path)) {
      return data.url || data.path;
    }
    throw new Error(data?.error || 'فشل رفع الصورة');
  }
  const formData = new FormData();
  formData.append('image', { uri: localUri, name: `net_${Date.now()}.jpg`, type: 'image/jpeg' } as any);
  formData.append('category', 'investigation');
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data?.url) throw new Error(data?.error || 'فشل رفع الصورة');
  return data.url;
}

export const NewAdvanceModal: React.FC<NewAdvanceModalProps> = ({
  visible,
  remainingThisMonth,
  internetUsedThisMonth = false,
  expectedSalary = 0,
  onCreated,
  onClose,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const copy = ADVANCES_COPY[lang] || ADVANCES_COPY.ar;
  const sc = STEP_COPY[lang] || STEP_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const maxAllowed = Math.max(0, Math.min(MONTHLY_ADVANCE_LIMIT, Math.floor(remainingThisMonth)));
  const isBelowMinSalary = expectedSalary < 600;
  const isPersonalLocked = isBelowMinSalary || maxAllowed < 50;
  const salaryLockedMsg =
    lang === 'en'
      ? 'Unlocks when expected salary reaches 600 SAR'
      : lang === 'ur'
        ? 'متوقع تنخواہ 600 ریال ہونے پر کھلے گا'
        : lang === 'bn'
          ? 'প্রত্যাশিত বেতন ৬০০ রিয়াল হলে চালু হবে'
          : 'تُفتح عند وصول الراتب المتوقع إلى 600 ر.س';

  const [step, setStep] = useState<ModalStep>('choose');
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [screenshotUri, setScreenshotUri] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      setStep('choose');
      setSelectedAmount(null);
      setScreenshotUri(null);
      setNotes('');
      setErrorMsg('');
      return;
    }
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      setKeyboardHeight(e?.endCoordinates?.height || 0);
    });
    const subHide = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  const handlePickScreenshot = async () => {
    if (submitting) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!picked.canceled && picked.assets?.[0]?.uri) {
        setScreenshotUri(picked.assets[0].uri);
        if (errorMsg) setErrorMsg('');
      }
    } catch {}
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (step === 'personal') {
      if (!selectedAmount) {
        setErrorMsg(sc.selectAmountErr);
        return;
      }
      if (selectedAmount > maxAllowed) {
        setErrorMsg(copy.exceedsLimitErr(maxAllowed));
        return;
      }
    } else if (step === 'internet') {
      if (!screenshotUri) {
        setErrorMsg(sc.screenshotRequiredErr);
        return;
      }
    } else {
      return;
    }

    Keyboard.dismiss();
    setErrorMsg('');
    setSubmitting(true);
    try {
      let uploadedImages: string[] = [];
      if (step === 'internet' && screenshotUri) {
        setUploadingImg(true);
        const url = await uploadInternetScreenshot(screenshotUri);
        uploadedImages = [url];
        setUploadingImg(false);
      }

      await apiRequest('/advances/request', {
        method: 'POST',
        body: JSON.stringify({
          type: step === 'internet' ? 'internet_advance' : 'advance',
          amount: step === 'internet' ? 100 : selectedAmount,
          notes: notes.trim(),
          images: uploadedImages,
        }),
        timeoutMs: 15000,
      });
      onCreated();
    } catch (err: any) {
      setErrorMsg(err?.message || copy.submitFailErr);
    } finally {
      setUploadingImg(false);
      setSubmitting(false);
    }
  };

  const modalTitle =
    step === 'choose' ? sc.chooseTitle : step === 'personal' ? sc.personalTitle : sc.internetTitle;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      <Pressable style={styles.modalBackdrop} onPress={handleClose}>
        <Pressable
          style={[
            styles.modalSheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              overflow: 'hidden',
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 20 : Math.max(insets.bottom, 16),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
          <View style={[styles.modalHeaderRow, { flexDirection: rowDir }]}>
            <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
              {step !== 'choose' && (
                <TouchableOpacity
                  onPress={() => {
                    setStep('choose');
                    setErrorMsg('');
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={21} color={colors.textPrimary} />
                </TouchableOpacity>
              )}
              <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign }]}>{modalTitle}</Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {step === 'choose' ? (
              <View style={{ gap: 12, paddingBottom: 6 }}>
                {/* Personal Advance Option (locked until expectedSalary >= 600) */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isPersonalLocked}
                  onPress={() => setStep('personal')}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: isPersonalLocked
                        ? isDarkMode
                          ? 'rgba(148,163,184,0.08)'
                          : '#f1f5f9'
                        : isDarkMode
                          ? 'rgba(16,185,129,0.1)'
                          : '#f0fdf4',
                      borderColor: isPersonalLocked ? colors.border : '#10b98155',
                      opacity: isPersonalLocked ? 0.65 : 1,
                      marginBottom: 0,
                    },
                  ]}
                >
                  <View style={[styles.itemTopRow, { flexDirection: rowDir }]}>
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 10, flex: 1 }}>
                      <Ionicons
                        name={isPersonalLocked ? 'lock-closed-outline' : 'cash-outline'}
                        size={24}
                        color={isPersonalLocked ? colors.textSecondary : (isDarkMode ? '#f5f5f5' : '#212121')}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign, fontSize: 15 }]}>
                          {sc.personalTitle}
                        </Text>
                        {(isBelowMinSalary || maxAllowed < 50) && (
                          <Text style={[styles.itemNotes, { color: colors.textSecondary, textAlign, marginTop: 2 }]}>
                            {isBelowMinSalary ? salaryLockedMsg : copy.limitReachedTitle}
                          </Text>
                        )}
                      </View>
                    </View>
                    <Ionicons
                      name={isPersonalLocked ? 'lock-closed' : isRTL ? 'chevron-back' : 'chevron-forward'}
                      size={18}
                      color={isPersonalLocked ? colors.textSecondary : (isDarkMode ? '#f5f5f5' : '#212121')}
                    />
                  </View>
                </TouchableOpacity>

                {/* Internet Advance Option */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={internetUsedThisMonth}
                  onPress={() => setStep('internet')}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: isDarkMode ? 'rgba(37,99,235,0.12)' : '#eff6ff',
                      borderColor: internetUsedThisMonth ? colors.border : '#3b82f655',
                      opacity: internetUsedThisMonth ? 0.5 : 1,
                      marginBottom: 0,
                    },
                  ]}
                >
                  <View style={[styles.itemTopRow, { flexDirection: rowDir }]}>
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 10, flex: 1 }}>
                      <Ionicons name="wifi-outline" size={24} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign, fontSize: 15 }]}>
                          {sc.internetTitle}
                        </Text>
                        <Text style={[styles.itemNotes, { color: colors.textSecondary, textAlign, marginTop: 2 }]}>
                          {internetUsedThisMonth ? sc.internetUsedBadge : sc.internetDesc}
                        </Text>
                      </View>
                    </View>
                    <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color="#2563eb" />
                  </View>
                </TouchableOpacity>
              </View>
            ) : step === 'personal' ? (
              <>
                <Text style={[styles.sectionLabel, { color: colors.textPrimary, textAlign }]}>
                  {`${sc.chooseAmountLabel} — ${copy.remainingLabel}: ${maxAllowed} ${copy.sar}`}
                </Text>

                <View style={[styles.quickChipsRow, { flexDirection: rowDir }]}>
                  {PERSONAL_DENOMINATIONS.map((val) => {
                    const disabled = val > maxAllowed || submitting;
                    const selected = selectedAmount === val;
                    return (
                      <TouchableOpacity
                        key={val}
                        activeOpacity={0.75}
                        disabled={disabled}
                        onPress={() => {
                          setSelectedAmount(val);
                          if (errorMsg) setErrorMsg('');
                        }}
                        style={[
                          styles.quickChip,
                          {
                            flex: 1,
                            minWidth: '45%',
                            alignItems: 'center',
                            paddingVertical: 14,
                            backgroundColor: selected
                              ? colors.primary
                              : isDarkMode
                                ? 'rgba(255,255,255,0.05)'
                                : '#f8fafc',
                            borderColor: selected ? colors.primary : colors.border,
                            opacity: disabled ? 0.35 : 1,
                          },
                        ]}
                      >
                        <Text style={[styles.quickChipText, { fontSize: 16, color: selected ? '#ffffff' : colors.textPrimary }]}>
                          {val} {copy.sar}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.sectionLabel, { color: colors.textPrimary, textAlign }]}>
                  {copy.notesLabel}
                </Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  editable={!submitting}
                  multiline
                  placeholder={copy.notesPlaceholder}
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.notesInput,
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
            ) : (
              <>
                <View
                  style={[
                    styles.limitBanner,
                    {
                      flexDirection: rowDir,
                      backgroundColor: isDarkMode ? 'rgba(37,99,235,0.12)' : '#eff6ff',
                      borderColor: isDarkMode ? 'rgba(59,130,246,0.35)' : '#bfdbfe',
                    },
                  ]}
                >
                  <Ionicons name="wifi" size={22} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                  <Text style={[styles.limitBannerSub, { flex: 1, color: isDarkMode ? '#93c5fd' : '#1e40af', fontWeight: '700', textAlign }]}>
                    {sc.internetFixedNote}
                  </Text>
                </View>

                <Text style={[styles.sectionLabel, { color: colors.textPrimary, textAlign }]}>
                  {sc.screenshotLabel}
                </Text>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={submitting}
                  onPress={handlePickScreenshot}
                  style={{
                    borderRadius: 14,
                    borderWidth: 1.4,
                    borderStyle: 'dashed',
                    borderColor: screenshotUri ? '#10b981' : colors.primary,
                    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                    padding: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  {screenshotUri ? (
                    <Image
                      source={{ uri: screenshotUri }}
                      style={{ width: '100%', height: 150, borderRadius: 10 }}
                      resizeMode="contain"
                    />
                  ) : (
                    <>
                      <Ionicons name="image-outline" size={28} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                      <Text style={{ color: colors.primary, fontSize: 13.5, fontWeight: '700', textAlign: 'center' }}>
                        {sc.pickScreenshotBtn}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {!!errorMsg && <Text style={[styles.errorText, { textAlign }]}>{errorMsg}</Text>}
              </>
            )}
          </ScrollView>

          {step !== 'choose' && (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={submitting}
              onPress={handleSubmit}
              style={[
                styles.submitBtn,
                AAMS_BUTTON_GRADIENT,
              ]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name={step === 'internet' ? 'wifi' : 'cash-outline'} size={18} color="#ffffff" />
              )}
              <Text style={styles.submitBtnText}>
                {uploadingImg ? sc.uploadingScreenshot : submitting ? copy.submittingBtn : copy.submitBtn}
              </Text>
            </TouchableOpacity>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};
