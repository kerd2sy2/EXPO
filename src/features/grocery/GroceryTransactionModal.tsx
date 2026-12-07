import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import {
  groceryTransactionModalStyles as styles,
  groceryModalImageStyles as imgStyles,
} from './groceryTransactionModalStyles';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../constants/delegateTheme';
import { formatImageUrl } from '../../services/api';
import { GroceryTransactionItem, GroceryTransactionType } from './groceryApi';

interface GroceryTransactionModalProps {
  visible: boolean;
  mode: GroceryTransactionType;
  editingItem: GroceryTransactionItem | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (data: {
    type: GroceryTransactionType;
    amount: number;
    payment_method?: 'cash' | 'transfer';
    description: string;
    image_url?: string;
  }) => Promise<void>;
}

const SAUDI_RIYAL_ICON = require('../../../assets/images/symbols/saudi_riyal.webp');

const sanitizeNumericInput = (raw: string): string => {
  const converted = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, '.')
    .replace(/[^\d.]/g, '');
  const parts = converted.split('.');
  if (parts.length <= 1) return converted;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
};

export const GroceryTransactionModal: React.FC<GroceryTransactionModalProps> = ({
  visible,
  mode,
  editingItem,
  colors,
  isDarkMode,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [amountText, setAmountText] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imagePreviewUri, setImagePreviewUri] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (editingItem) {
      setAmountText(String(editingItem.amount));
      setDescription(editingItem.description || '');
      setPaymentMethod(editingItem.payment_method === 'transfer' ? 'transfer' : 'cash');
      setImageBase64(editingItem.image_url || undefined);
      setImagePreviewUri(editingItem.image_url ? formatImageUrl(editingItem.image_url) : null);
    } else {
      setAmountText('');
      setDescription('');
      setPaymentMethod('cash');
      setImageBase64(undefined);
      setImagePreviewUri(null);
    }
  }, [visible, editingItem, mode]);

  const activeType: GroceryTransactionType = editingItem ? editingItem.type : mode;
  const isPurchase = activeType === 'PURCHASE';
  const iconInk = isDarkMode ? '#F5F5F5' : '#212121';
  const softSurface = isDarkMode ? '#18181b' : '#f4f4f5';
  const cameraTint = isDarkMode ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7';
  const galleryTint = isDarkMode ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe';

  const pickImage = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('تنبيه', 'اسمح للتطبيق بالكاميرا عشان تصور البضاعة');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('تنبيه', 'اسمح للتطبيق بالمعرض عشان تختار صورة');
          return;
        }
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.6,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.6,
            base64: true,
          });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setImagePreviewUri(asset.uri);
        if (asset.base64) {
          const mime = asset.mimeType || 'image/jpeg';
          setImageBase64(`data:${mime};base64,${asset.base64}`);
        }
      }
    } catch {
      Alert.alert('خطأ', 'معرفناش نفتح الكاميرا أو المعرض');
    }
  };

  const handleSave = async () => {
    const normalized = sanitizeNumericInput(amountText);
    const parsed = parseFloat(normalized);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      Alert.alert('تنبيه', 'اكتب مبلغ صح أكبر من صفر');
      return;
    }

    await onSubmit({
      type: activeType,
      amount: parsed,
      payment_method: isPurchase ? undefined : paymentMethod,
      description: description.trim(),
      image_url: imageBase64,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={[
                styles.sheet,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1' },
                ]}
              />

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                  {editingItem
                    ? 'تعديل الحركة'
                    : isPurchase
                    ? 'تسجيل بضاعة أخدتها'
                    : 'تسجيل مبلغ دفعته للبقال'}
                </Text>

                <Text style={[styles.label, { color: colors.textPrimary }]}>السعر *</Text>
                <View
                  style={[
                    styles.amountBox,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                    },
                  ]}
                >
                  <TextInput
                    value={amountText}
                    onChangeText={setAmountText}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#94a3b8"
                    style={[styles.amountInputField, { color: colors.textPrimary }]}
                  />
                  <Image
                    source={SAUDI_RIYAL_ICON}
                    style={[imgStyles.riyalInputIcon, { tintColor: colors.textSecondary }]}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.switchRow}>
                  <Text style={[styles.label, { color: colors.textPrimary, marginTop: 0, marginBottom: 0 }]}>
                    البيان أو ملحوظة (اختياري)
                  </Text>
                  {!isPurchase && (
                    <Switch
                      value={paymentMethod === 'transfer'}
                      onValueChange={(val) => setPaymentMethod(val ? 'transfer' : 'cash')}
                      trackColor={{ false: '#cbd5e1', true: '#10b981' }}
                      thumbColor="#ffffff"
                      style={styles.compactSwitch}
                    />
                  )}
                </View>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder={isPurchase ? 'مثال: مياه، مناديل، قهوة...' : 'مثال: دفعة من الحساب...'}
                  placeholderTextColor="#94a3b8"
                  multiline
                  numberOfLines={2}
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      color: colors.textPrimary,
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                    },
                  ]}
                />

                {isPurchase ? (
                  <>
                    <Text style={[styles.label, { color: colors.textPrimary }]}>
                      صورة البضاعة (اختياري)
                    </Text>
                    <View style={styles.photoBtnsRow}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => pickImage(true)}
                        style={[
                          styles.photoBtn,
                          { backgroundColor: softSurface, borderColor: colors.border },
                        ]}
                      >
                        <Ionicons name="camera-outline" size={18} color={iconInk} />
                        <Text style={[styles.photoBtnText, { color: colors.textPrimary }]}>
                          صور البضاعة
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => pickImage(false)}
                        style={[
                          styles.photoBtn,
                          { backgroundColor: softSurface, borderColor: colors.border },
                        ]}
                      >
                        <Ionicons name="images-outline" size={18} color={iconInk} />
                        <Text style={[styles.photoBtnText, { color: colors.textPrimary }]}>
                          من المعرض
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : paymentMethod === 'transfer' ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => pickImage(false)}
                    style={[
                      styles.photoBtn,
                      {
                        marginTop: 12,
                        backgroundColor: softSurface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons name="images-outline" size={18} color={iconInk} />
                    <Text style={[styles.photoBtnText, { color: colors.textPrimary }]}>
                      اختيار اسكرين من المعرض
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {imagePreviewUri && (
                  <View
                    style={[
                      styles.previewRow,
                      { backgroundColor: softSurface, borderColor: colors.border },
                    ]}
                  >
                    <Image source={{ uri: imagePreviewUri }} style={imgStyles.previewThumb} />
                    <View style={styles.previewInfo}>
                      <Text style={[styles.previewLabel, { color: colors.textPrimary }]}>
                        تم إرفاق الصورة
                      </Text>
                      <Text style={[styles.previewSub, { color: colors.textSecondary }]}>
                        هتتحفظ مع الحركة تلقائياً
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setImagePreviewUri(null);
                        setImageBase64('');
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.removePhotoBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.footerBtns}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={submitting}
                    onPress={handleSave}
                    style={[
                      styles.saveBtn,
                      isPurchase ? AAMS_BUTTON_GRADIENT : styles.savePaymentBtn,
                      { opacity: submitting ? 0.65 : 1 },
                    ]}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveBtnText}>
                        {editingItem ? 'حفظ التعديل' : isPurchase ? 'سجّل البضاعة' : 'سجّل الدفع'}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={submitting}
                    onPress={onClose}
                    style={[styles.cancelBtn, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.cancelBtnText, { color: colors.textPrimary }]}>إلغاء</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
