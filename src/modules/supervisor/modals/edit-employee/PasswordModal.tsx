import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { supervisorApi } from '../../services/supervisorApi';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { copyTextToClipboard } from './mediaHelpers';

interface EmployeePasswordModalProps {
  visible: boolean;
  employeeId: string;
  employeeName: string;
  onClose: () => void;
  onPasswordSaved: (newPassword: string) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

const generateFourDigitPin = (): string =>
  String(Math.floor(1000 + Math.random() * 9000));

/** Bottom sheet modal to manually enter or auto-generate a visible 4-digit password for an employee. */
export const EmployeePasswordModal: React.FC<EmployeePasswordModalProps> = ({
  visible,
  employeeId,
  employeeName,
  onClose,
  onPasswordSaved,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (visible) {
      setPassword('');
      setErrorText('');
      setCopied(false);
    }
  }, [visible]);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const inputBg = isDarkMode ? '#1e293b' : '#f8fafc';

  const handleGeneratePin = () => {
    const pin = generateFourDigitPin();
    setPassword(pin);
    setErrorText('');
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!password.trim()) return;
    const ok = await copyTextToClipboard(password.trim());
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleSave = async () => {
    const clean = toEnglishDigits(password.trim());
    if (clean.length < 4) {
      setErrorText('كلمة المرور يجب أن تكون 4 خانات على الأقل');
      return;
    }
    try {
      setSaving(true);
      setErrorText('');
      await supervisorApi.resetEmployeePassword(employeeId, clean);
      onPasswordSaved(clean);
      onClose();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: 'تم تغيير كلمة المرور',
          message: `كلمة المرور الجديدة للموظف (${employeeName}):\n${clean}`,
        });
      }, 150);
    } catch (err: any) {
      setErrorText(err?.message || 'تعذر تغيير كلمة المرور، حاول مرة أخرى');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.58)' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={saving ? undefined : onClose} />

        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: Platform.OS === 'ios' ? 30 : 20,
            maxHeight: '88%',
          }}
        >
          {/* Handle Bar */}
          <View
            style={{
              width: 42,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.border,
              alignSelf: 'center',
              marginBottom: 12,
            }}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            contentContainerStyle={{ gap: 14 }}
          >

          {/* Title */}
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: '#f59e0b1a',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="key-outline" size={21} color="#f59e0b" />
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.textPrimary }}>
                تغيير كلمة المرور
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }} numberOfLines={1}>
                {employeeName}
              </Text>
            </View>
          </View>

          {/* Visible Password Input + Copy Inside */}
          <View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, textAlign: alignTxt, marginBottom: 6 }}>
              كلمة المرور الجديدة (ظاهرة للمشرف)
            </Text>
            <View
              style={{
                height: 50,
                borderRadius: 12,
                borderWidth: 1.2,
                borderColor: errorText ? '#ef4444' : password.trim().length >= 4 ? '#16a34a' : colors.border,
                backgroundColor: inputBg,
                flexDirection: rowDir,
                alignItems: 'center',
                paddingHorizontal: 8,
              }}
            >
              <TextInput
                style={{
                  flex: 1,
                  height: '100%',
                  paddingHorizontal: 10,
                  fontSize: 19,
                  fontWeight: '800',
                  letterSpacing: 3,
                  color: colors.textPrimary,
                  textAlign: 'center',
                }}
                value={password}
                onChangeText={(v) => {
                  setPassword(toEnglishDigits(v));
                  if (errorText) setErrorText('');
                }}
                placeholder="اكتب كلمة السر أو أنشئ 4 أرقام"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                onPress={handleCopy}
                disabled={!password.trim()}
                activeOpacity={0.7}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: copied ? '#16a34a20' : colors.primary + '16',
                  opacity: password.trim() ? 1 : 0.4,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={copied ? 'checkmark' : 'copy-outline'}
                  size={18}
                  color={copied ? '#16a34a' : colors.primary}
                />
              </TouchableOpacity>
            </View>

            {!!errorText && (
              <Text style={{ fontSize: 12, color: '#ef4444', fontWeight: '600', textAlign: alignTxt, marginTop: 6 }}>
                {errorText}
              </Text>
            )}
          </View>

          {/* Generate Random 4-Digit PIN Button */}
          <TouchableOpacity
            onPress={handleGeneratePin}
            disabled={saving}
            activeOpacity={0.8}
            style={{
              height: 44,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#f59e0b55',
              backgroundColor: '#f59e0b16',
              flexDirection: rowDir,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <Ionicons name="shuffle-outline" size={19} color="#d97706" />
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#d97706' }}>
              إنشاء 4 أرقام عشوائية
            </Text>
          </TouchableOpacity>

          {/* Footer Actions */}
          <View style={{ flexDirection: rowDir, gap: 10, marginTop: 4 }}>
            <TouchableOpacity
              onPress={onClose}
              disabled={saving}
              activeOpacity={0.75}
              style={{
                flex: 0.42,
                height: 46,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textSecondary }}>إلغاء</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
              style={{
                flex: 1,
                height: 46,
                borderRadius: 12,
                backgroundColor: colors.primary,
                opacity: saving ? 0.7 : 1,
                flexDirection: rowDir,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={19} color="#ffffff" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}>حفظ كلمة المرور</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
