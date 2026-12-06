import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
  Keyboard,
  ScrollView,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { useKeyboardHeight } from '../../../../hooks/app/useKeyboardHeight';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';
import { compressPickedImage } from '../screens/home/helpers';
import { styles } from './addCustodyStyles';

export type CustodyPaymentMethod = 'cash' | 'transfer';

interface AhdaAddCustodyModalProps {
  visible: boolean;
  colors: ThemeColors;
  isDarkMode?: boolean;
  selectedDate: string;
  custodyTotalAvailable: number;
  addCustodyAmount: string;
  setAddCustodyAmount: (val: string) => void;
  loading: boolean;
  onSave: (paymentMethod: CustodyPaymentMethod, transferImageUri: string | null) => void;
  onClose: () => void;
}

export const AhdaAddCustodyModal: React.FC<AhdaAddCustodyModalProps> = ({
  visible,
  colors,
  isDarkMode = false,
  selectedDate,
  custodyTotalAvailable,
  addCustodyAmount,
  setAddCustodyAmount,
  loading,
  onSave,
  onClose,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<CustodyPaymentMethod>('cash');
  const [transferImageUri, setTransferImageUri] = useState<string | null>(null);
  const [pickingImage, setPickingImage] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPaymentMethod('cash');
      setTransferImageUri(null);
      setPickingImage(false);
    }
  }, [visible]);

  const iconColor = isDarkMode ? '#f5f5f5' : '#212121';
  const softSurface = isDarkMode ? '#18181b' : '#f4f4f5';

  const handlePickTransferImage = async (useCamera: boolean) => {
    try {
      Keyboard.dismiss();
      setPickingImage(true);
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (perm.status !== 'granted') {
        Alert.alert(
          'إذن مطلوب',
          useCamera
            ? 'يرجى السماح للتطبيق بالوصول للكاميرا لتصوير إيصال التحويل'
            : 'يرجى السماح للتطبيق بالوصول لمعرض الصور لاختيار صورة التحويل'
        );
        return;
      }

      const pickerFn = useCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const result = await pickerFn({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        const compressed = await compressPickedImage(result.assets[0].uri);
        setTransferImageUri(compressed || result.assets[0].uri);
      }
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذر اختيار صورة التحويل');
    } finally {
      setPickingImage(false);
    }
  };

  const handleConfirm = () => {
    if (paymentMethod === 'transfer' && !transferImageUri) {
      Alert.alert('مطلوب صورة التحويل', 'يرجى إرفاق صورة (سكرين شوت) التحويل البنكي قبل التأكيد.');
      return;
    }
    onSave(paymentMethod, paymentMethod === 'transfer' ? transferImageUri : null);
  };

  const keyboardHeight = useKeyboardHeight(visible);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.keyboardModalWrapper,
          keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 20 } : undefined,
        ]}
      >
        <View style={styles.bottomSheetBackdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
          <View style={[styles.bottomSheetBox, { backgroundColor: colors.card, borderColor: colors.border, zIndex: 10 }]}>
            <View style={styles.sheetIndicator} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>إضافة مبالغ للعهدة</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4, marginBottom: 14 }}>
                <Text style={[styles.sheetDesc, { color: colors.textSecondary, marginBottom: 0 }]}>
                  التاريخ: {selectedDate} • الرصيد المتاح الحالي: {custodyTotalAvailable.toLocaleString()}
                </Text>
                <Image
                  source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                  style={{ width: 11, height: 11, tintColor: colors.textSecondary }}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>
                  المبلغ المراد إضافته للعهدة (ريال) *
                </Text>
                <TextInput
                  style={[
                    styles.inputBox,
                    { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary },
                  ]}
                  placeholder="مثال: 500"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  value={addCustodyAmount}
                  onChangeText={setAddCustodyAmount}
                  autoFocus
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>طريقة استلام العهدة *</Text>
                <View style={styles.methodRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setPaymentMethod('cash')}
                    style={[
                      styles.methodCard,
                      {
                        backgroundColor:
                          paymentMethod === 'cash'
                            ? isDarkMode
                              ? 'rgba(22, 163, 74, 0.16)'
                              : '#f0fdf4'
                            : softSurface,
                        borderColor: paymentMethod === 'cash' ? '#16a34a' : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.methodIconWrap,
                        { backgroundColor: isDarkMode ? 'rgba(22,163,74,0.2)' : '#dcfce7' },
                      ]}
                    >
                      <Ionicons name="cash-outline" size={18} color={iconColor} />
                    </View>
                    <Text
                      style={[
                        styles.methodLabel,
                        { color: paymentMethod === 'cash' ? colors.textPrimary : colors.textSecondary },
                      ]}
                    >
                      نقدي (كاش)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      Keyboard.dismiss();
                      setPaymentMethod('transfer');
                    }}
                    style={[
                      styles.methodCard,
                      {
                        backgroundColor:
                          paymentMethod === 'transfer'
                            ? isDarkMode
                              ? 'rgba(37, 99, 235, 0.16)'
                              : '#eff6ff'
                            : softSurface,
                        borderColor: paymentMethod === 'transfer' ? '#2563eb' : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.methodIconWrap,
                        { backgroundColor: isDarkMode ? 'rgba(37,99,235,0.2)' : '#dbeafe' },
                      ]}
                    >
                      <Ionicons name="swap-horizontal-outline" size={18} color={iconColor} />
                    </View>
                    <Text
                      style={[
                        styles.methodLabel,
                        { color: paymentMethod === 'transfer' ? colors.textPrimary : colors.textSecondary },
                      ]}
                    >
                      تحويل بنكي
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {paymentMethod === 'transfer' && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>
                    صورة التحويل البنكي (سكرين شوت) *
                  </Text>

                  {transferImageUri ? (
                    <View style={[styles.previewCard, { backgroundColor: softSurface, borderColor: colors.border }]}>
                      <ExpoImage
                        source={{ uri: transferImageUri }}
                        style={styles.previewImage}
                        contentFit="contain"
                        transition={0}
                      />
                      <View style={styles.previewActions}>
                        <TouchableOpacity
                          style={[styles.previewActionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                          onPress={() => handlePickTransferImage(false)}
                          disabled={pickingImage}
                        >
                          <Ionicons name="images-outline" size={15} color={iconColor} />
                          <Text style={[styles.previewActionText, { color: colors.textPrimary }]}>تغيير الصورة</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.previewActionBtn,
                            { backgroundColor: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.25)' },
                          ]}
                          onPress={() => setTransferImageUri(null)}
                        >
                          <Ionicons name="trash-outline" size={15} color="#ef4444" />
                          <Text style={[styles.previewActionText, { color: '#ef4444' }]}>حذف</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.uploadRow}>
                      <TouchableOpacity
                        style={[styles.uploadBtn, { backgroundColor: softSurface, borderColor: colors.border }]}
                        onPress={() => handlePickTransferImage(false)}
                        disabled={pickingImage}
                        activeOpacity={0.8}
                      >
                        {pickingImage ? (
                          <ActivityIndicator size="small" color={iconColor} />
                        ) : (
                          <>
                            <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: isDarkMode ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe', alignItems: 'center', justifyContent: 'center' }}>
                              <Ionicons name="images-outline" size={17} color={iconColor} />
                            </View>
                            <Text style={[styles.uploadBtnText, { color: colors.textPrimary }]}>
                              اختيار سكرين التحويل
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.uploadCamBtn, { backgroundColor: softSurface, borderColor: colors.border }]}
                        onPress={() => handlePickTransferImage(true)}
                        disabled={pickingImage}
                        activeOpacity={0.8}
                      >
                        <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7', alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="camera-outline" size={17} color={iconColor} />
                        </View>
                        <Text style={[styles.uploadBtnText, { color: colors.textPrimary }]}>الكاميرا</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              <View style={styles.sheetActions}>
                <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={onClose}>
                  <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>إلغاء</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveBtn, AAMS_BUTTON_GRADIENT, { opacity: loading ? 0.7 : 1 }]}
                  disabled={loading || pickingImage}
                  onPress={handleConfirm}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.saveBtnText}>تأكيد الإضافة للعهدة</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
};
