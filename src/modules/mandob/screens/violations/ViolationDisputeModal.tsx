import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
  KeyboardEvent,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import { apiRequest, DelegateViolation } from '../../../../services/api';

interface ViolationDisputeModalProps {
  visible: boolean;
  item: DelegateViolation;
  employee?: EmployeeProfile | null;
  onDisputeSubmitted?: () => void;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const DISPUTE_COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    placeholder: string;
    submitBtn: string;
    sendingBtn: string;
    emptyErr: string;
    failErr: string;
    successTitle: string;
    successSub: string;
    doneBtn: string;
  }
> = {
  ar: {
    title: 'تقديم اعتراض على الخصم',
    subtitle: 'سيتم إرسال اعتراضك مباشرة كـ تذكرة إلى الإدارة للمراجعة',
    placeholder: 'اكتب سبب اعتراضك والتفاصيل بوضوح...',
    submitBtn: 'إرسال الاعتراض',
    sendingBtn: 'جاري الإرسال...',
    emptyErr: 'يرجى كتابة سبب الاعتراض أولاً',
    failErr: 'تعذر إرسال الاعتراض، يرجى المحاولة مرة أخرى',
    successTitle: 'تم إرسال الاعتراض بنجاح',
    successSub: 'تم إنشاء تذكرة برقم الخصم وإرسالها للإدارة للمراجعة',
    doneBtn: 'حسناً',
  },
  en: {
    title: 'Submit Deduction Dispute',
    subtitle: 'Your dispute will be sent directly as a support ticket for review',
    placeholder: 'Write your dispute reason clearly...',
    submitBtn: 'Submit Dispute',
    sendingBtn: 'Submitting...',
    emptyErr: 'Please enter your dispute reason first',
    failErr: 'Failed to submit dispute, please try again',
    successTitle: 'Dispute Submitted',
    successSub: 'A support ticket has been created for management review',
    doneBtn: 'Done',
  },
  ur: {
    title: 'کٹوتی پر اعتراض جمع کروائیں',
    subtitle: 'آپ کا اعتراض براہ راست ٹکٹ کے طور پر انتظامیہ کو بھیجا جائے گا',
    placeholder: 'اپنے اعتراض کی وجہ واضح طور پر لکھیں...',
    submitBtn: 'اعتراض بھیجیں',
    sendingBtn: 'بھیجا جا رہا ہے...',
    emptyErr: 'براہ کرم پہلے اعتراض کی وجہ لکھیں',
    failErr: 'اعتراض بھیجنے میں ناکامی، دوبارہ کوشش کریں',
    successTitle: 'اعتراض کامیابی سے بھیج دیا گیا',
    successSub: 'جائزے کے لیے سپورٹ ٹکٹ بنا دیا گیا ہے',
    doneBtn: 'ٹھیک ہے',
  },
  bn: {
    title: 'কর্তনের বিরুদ্ধে আপত্তি জানান',
    subtitle: 'আপনার আপত্তি সরাসরি সাপোর্ট টিকিট হিসেবে পাঠানো হবে',
    placeholder: 'আপনার আপত্তির কারণ স্পষ্টভাবে লিখুন...',
    submitBtn: 'আপত্তি পাঠান',
    sendingBtn: 'পাঠানো হচ্ছে...',
    emptyErr: 'অনুগ্রহ করে প্রথমে আপত্তির কারণ লিখুন',
    failErr: 'আপত্তি পাঠানো যায়নি, আবার চেষ্টা করুন',
    successTitle: 'আপত্তি সফলভাবে পাঠানো হয়েছে',
    successSub: 'পর্যালোচনার জন্য একটি টিকিট তৈরি করা হয়েছে',
    doneBtn: 'ঠিক আছে',
  },
};

export const ViolationDisputeModal: React.FC<ViolationDisputeModalProps> = ({
  visible,
  item,
  employee,
  onDisputeSubmitted,
  onClose,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const copy = DISPUTE_COPY[lang] || DISPUTE_COPY.ar;
  const [reasonText, setReasonText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      setKeyboardHeight(e?.endCoordinates?.height || 0);
    });
    const subHide = Keyboard.addListener(hideEv, () => {
      setKeyboardHeight(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [visible]);

  const handleClose = () => {
    setReasonText('');
    setErrorMsg('');
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = reasonText.trim();
    if (!trimmed) {
      setErrorMsg(copy.emptyErr);
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const refNum = item.violation_number ? `#${item.violation_number}` : '';
      const subject = `اعتراض على خصم ${refNum} — ${item.reason || 'جزاء إداري'}`.trim();
      const description = [
        `رقم الخصم/الشكوى: ${refNum || item.id}`,
        `القيمة: ${Number(item.amount || 0)} ر.س`,
        `السبب المسجل: ${item.reason || '-'}`,
        `اعتراض المندوب:\n${trimmed}`,
      ].join('\n');

      await apiRequest('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: employee?.id || item.employee_id || undefined,
          violation_id: item.id,
          branch_id: (employee as any)?.branch_id || undefined,
          subject,
          category: 'FINANCIAL',
          priority: 'HIGH',
          description,
        }),
        timeoutMs: 10000,
      });

      setSubmitted(true);
      onDisputeSubmitted?.();
    } catch {
      setErrorMsg(copy.failErr);
    } finally {
      setSubmitting(false);
    }
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropDismiss} onPress={handleClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              overflow: 'hidden',
              paddingBottom:
                keyboardHeight > 0
                  ? keyboardHeight + insets.bottom + 25
                  : Math.max(insets.bottom, 24),
            },
          ]}
        >
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />

          <View style={[styles.header, { borderBottomColor: colors.border, flexDirection: rowDir }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{copy.title}</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                {copy.subtitle}
              </Text>
            </View>
          </View>

          {submitted ? (
            <View style={styles.successWrap}>
              <View style={styles.successCircle}>
                <Ionicons name="checkmark" size={30} color="#10b981" />
              </View>
              <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
                {copy.successTitle}
              </Text>
              <Text style={[styles.successSub, { color: colors.textSecondary }]}>
                {copy.successSub}
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, width: '100%' }]}
                onPress={handleClose}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryBtnText}>{copy.doneBtn}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.formBody}>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: errorMsg ? '#ef4444' : colors.inputBorder,
                    color: colors.textPrimary,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
                placeholder={copy.placeholder}
                placeholderTextColor="#94a3b8"
                value={reasonText}
                onChangeText={(txt) => {
                  setReasonText(txt);
                  if (errorMsg) setErrorMsg('');
                }}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                autoFocus
              />

              {errorMsg ? (
                <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left' }]}>
                  {errorMsg}
                </Text>
              ) : null}

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 },
                ]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                    <ActivityIndicator size="small" color="#ffffff" />
                    <Text style={styles.primaryBtnText}>{copy.sendingBtn}</Text>
                  </View>
                ) : (
                  <View style={[styles.btnRow, { flexDirection: rowDir }]}>
                    <Ionicons name="send-outline" size={17} color="#ffffff" />
                    <Text style={styles.primaryBtnText}>{copy.submitBtn}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.48)', justifyContent: 'flex-end' },
  backdropDismiss: { flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingTop: 10, paddingBottom: 24 },
  handleBar: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  header: { paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, alignItems: 'center', gap: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  subtitle: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  formBody: { paddingHorizontal: 18, paddingTop: 16, gap: 12 },
  input: { minHeight: 112, borderRadius: 14, borderWidth: 1, padding: 14, fontSize: 14.5, fontWeight: '600' },
  errorText: { color: '#ef4444', fontSize: 12.5, fontWeight: '700' },
  primaryBtn: { height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnRow: { alignItems: 'center', gap: 8 },
  primaryBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  successWrap: { paddingHorizontal: 20, paddingTop: 22, alignItems: 'center', gap: 10 },
  successCircle: { width: 58, height: 58, borderRadius: 29, backgroundColor: 'rgba(16, 185, 129, 0.14)', alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  successSub: { fontSize: 13, fontWeight: '500', textAlign: 'center', marginBottom: 8 },
});
