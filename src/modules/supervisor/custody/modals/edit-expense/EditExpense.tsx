import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  ScrollView,
  Platform,
  Dimensions,
  ActivityIndicator,
  Keyboard,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../../../constants/delegateTheme';
import { CategoryItem } from '../AddExpense';
import { CustodyDayData } from '../../../../../shared/services/custodyApi';
import { ModuleErrorBoundary } from '../../../../../components/error-boundaries/ModuleErrorBoundary';
import { EditExpenseDateSection } from './DateSection';
import { ahdaEditExpenseStyles as styles } from './styles';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface AhdaEditExpenseModalProps {
  visible: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  categories: CategoryItem[];
  editCategory: string;
  setEditCategory: (cat: string) => void;
  editAmount: string;
  setEditAmount: (amt: string) => void;
  editRecipient: string;
  setEditRecipient: (rec: string) => void;
  editDate: string;
  setEditDate: (date: string) => void;
  days?: CustodyDayData[];
  editExportNumber?: string;
  setEditExportNumber?: (val: string) => void;
  editImageUri: string | null;
  setEditImageUri: (uri: string | null) => void;
  onPickImage: (fromCamera: boolean) => void;
  loading: boolean;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

export const AhdaEditExpenseModal: React.FC<AhdaEditExpenseModalProps> = ({
  visible,
  colors,
  isDarkMode,
  categories,
  editCategory,
  setEditCategory,
  editAmount,
  setEditAmount,
  editRecipient,
  setEditRecipient,
  editDate,
  setEditDate,
  days = [],
  editExportNumber = '',
  setEditExportNumber,
  editImageUri,
  setEditImageUri,
  onPickImage,
  loading,
  onSave,
  onDelete,
  onClose,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const currentCat = categories.find((c) => c.key === editCategory) || categories[0];
  const isAdvanceCategory = editCategory === 'internet_advance' || editCategory === 'advance';

  const editAmountRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const editExportNumberRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const editRecipientRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  const dismissAndBlurAll = useCallback(() => {
    Keyboard.dismiss();
    editAmountRef.current?.blur();
    editExportNumberRef.current?.blur();
    editRecipientRef.current?.blur();
  }, []);

  useEffect(() => {
    if (editImageUri) {
      dismissAndBlurAll();
      const t1 = setTimeout(dismissAndBlurAll, 100);
      const t2 = setTimeout(dismissAndBlurAll, 300);
      const t3 = setTimeout(dismissAndBlurAll, 600);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }
  }, [editImageUri, dismissAndBlurAll]);

  useEffect(() => {
    if (!visible) {
      dismissAndBlurAll();
    }
  }, [visible, dismissAndBlurAll]);

  const keyboardOffsetAnim = useRef(new Animated.Value(0)).current;
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    let currentHeight = 0;

    const onShow = (e: any) => {
      setIsKeyboardVisible(true);
      // On Android, native <Modal> already resizes with adjustResize — adding paddingBottom causes 2x push off-screen
      if (Platform.OS !== 'ios') return;
      const targetHeight = (e?.endCoordinates?.height || 280) + 20;
      if (currentHeight === targetHeight) return;
      currentHeight = targetHeight;

      Animated.timing(keyboardOffsetAnim, {
        toValue: targetHeight,
        duration: e?.duration || 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const onHide = (e: any) => {
      currentHeight = 0;
      setIsKeyboardVisible(false);
      if (Platform.OS !== 'ios') return;

      Animated.timing(keyboardOffsetAnim, {
        toValue: 0,
        duration: e?.duration || 200,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const willShowSub = Keyboard.addListener('keyboardWillShow', onShow);
    const didShowSub = Keyboard.addListener('keyboardDidShow', onShow);
    const willHideSub = Keyboard.addListener('keyboardWillHide', onHide);
    const didHideSub = Keyboard.addListener('keyboardDidHide', onHide);

    return () => {
      willShowSub.remove();
      didShowSub.remove();
      willHideSub.remove();
      didHideSub.remove();
    };
  }, [keyboardOffsetAnim]);

  const handlePick = (fromCamera: boolean) => {
    dismissAndBlurAll();
    onPickImage(fromCamera);
  };

  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const softSurface = isDarkMode ? '#18181b' : '#f4f4f5';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Animated.View
        style={[
          styles.bottomSheetBackdrop,
          { paddingBottom: keyboardOffsetAnim },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (isKeyboardVisible) {
              Keyboard.dismiss();
            } else {
              onClose();
            }
          }}
        />
        <View style={[styles.bottomSheetBox, { backgroundColor: colors.card, borderColor: colors.border, zIndex: 10 }]}>
          <View style={styles.sheetIndicator} />

          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>تعديل الفاتورة</Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            style={{ maxHeight: SCREEN_HEIGHT * 0.58 }}
            contentContainerStyle={{ paddingBottom: 10 }}
          >
            <View style={styles.inputGroup}>
              <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>نوع المصروف (القسم)</Text>
              <TouchableOpacity
                style={[
                  styles.dropdownBar,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: dropdownOpen ? iconInk : colors.inputBorder,
                  },
                ]}
                onPress={() => setDropdownOpen(!dropdownOpen)}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownSelectedRow}>
                  <View style={[styles.dropdownCatIcon, { backgroundColor: isDarkMode ? `${currentCat.color}28` : currentCat.bg }]}>
                    <Ionicons name={currentCat.icon as any} size={16} color={iconInk} />
                  </View>
                  <Text style={[styles.dropdownBarText, { color: colors.textPrimary }]}>
                    {currentCat.label}
                  </Text>
                </View>
                <Ionicons
                  name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>

              {dropdownOpen && (
                <View
                  style={[
                    styles.dropdownList,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {categories.map((c) => {
                    const isSelected = editCategory === c.key;
                    return (
                      <TouchableOpacity
                        key={c.key}
                        style={[
                          styles.dropdownItem,
                          isSelected && { backgroundColor: softSurface },
                        ]}
                        onPress={() => {
                          setEditCategory(c.key);
                          setDropdownOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <View style={styles.dropdownItemRight}>
                          <View style={[styles.dropdownCatIcon, { backgroundColor: isDarkMode ? `${c.color}28` : c.bg }]}>
                            <Ionicons name={c.icon as any} size={15} color={iconInk} />
                          </View>
                          <Text
                            style={[
                              styles.dropdownItemText,
                              {
                                color: colors.textPrimary,
                                fontWeight: isSelected ? '800' : '600',
                              },
                            ]}
                          >
                            {c.label}
                          </Text>
                        </View>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            <ModuleErrorBoundary moduleName="تقويم تعديل الفاتورة">
              <EditExpenseDateSection
                colors={colors}
                isDarkMode={isDarkMode}
                editDate={editDate}
                setEditDate={setEditDate}
                days={days}
              />
            </ModuleErrorBoundary>

            <View style={styles.inputGroup}>
              <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>المبلغ المصروف (ريال) *</Text>
              <TextInput
                ref={editAmountRef}
                style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                placeholder="0.00"
                placeholderTextColor="#94a3b8"
                keyboardType="decimal-pad"
                value={editAmount}
                onChangeText={setEditAmount}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>البيان التفصيلي</Text>
              <TextInput
                ref={editRecipientRef}
                style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                placeholder="البيان التفصيلي للفاتورة"
                placeholderTextColor="#94a3b8"
                value={editRecipient}
                onChangeText={setEditRecipient}
              />
            </View>

            {isAdvanceCategory && (
              <View style={styles.inputGroup}>
                <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <Text style={[styles.sheetLabel, { color: colors.textPrimary, marginBottom: 0 }]}>
                    رقم الوارد *
                  </Text>
                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: softSurface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 7 }}>
                    <Ionicons name="barcode-outline" size={12} color={iconInk} />
                    <Text style={{ fontSize: 11, color: colors.textPrimary, fontWeight: '700' }}>رقم الوارد</Text>
                  </View>
                </View>
                <TextInput
                  ref={editExportNumberRef}
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 15,
                      textAlign: 'right',
                    },
                  ]}
                  placeholder="مثال: 1/أ"
                  placeholderTextColor="#94a3b8"
                  value={editExportNumber}
                  onChangeText={(val) => setEditExportNumber && setEditExportNumber(val)}
                />
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 4, textAlign: 'right' }}>
                  تسلسل رقم الوارد (مثل 1/أ، 2/أ) مع إمكانية تعديل الرقم أو الحرف
                </Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.sheetLabel, { color: colors.textPrimary }]}>صورة الفاتورة المرفقة</Text>
              {editImageUri ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: editImageUri }} style={styles.previewImage} resizeMode="cover" />
                  <TouchableOpacity
                    style={styles.removeImageBtn}
                    onPress={() => setEditImageUri(null)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="trash-outline" size={15} color="#ffffff" style={{ marginLeft: 4 }} />
                    <Text style={styles.removeImageText}>حذف الصورة</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.imagePickRow}>
                  <TouchableOpacity
                    style={[styles.pickBtn, { backgroundColor: softSurface, borderColor: colors.border }]}
                    onPress={() => handlePick(true)}
                    activeOpacity={0.8}
                  >
                    <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="camera-outline" size={17} color={iconInk} />
                    </View>
                    <Text style={[styles.pickBtnText, { color: colors.textPrimary }]}>تصوير بالكاميرا</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.pickBtn, { backgroundColor: softSurface, borderColor: colors.border }]}
                    onPress={() => handlePick(false)}
                    activeOpacity={0.8}
                  >
                    <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: isDarkMode ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="images-outline" size={17} color={iconInk} />
                    </View>
                    <Text style={[styles.pickBtnText, { color: colors.textPrimary }]}>من المعرض</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View style={styles.sheetActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                disabled={loading}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>إلغاء</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtn, AAMS_BUTTON_GRADIENT, { opacity: loading ? 0.7 : 1 }]}
                disabled={loading}
                onPress={onSave}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <View style={styles.btnInnerRow}>
                    <Ionicons name="checkmark-done-outline" size={18} color="#ffffff" style={{ marginLeft: 6 }} />
                    <Text style={styles.saveBtnText}>حفظ التعديل</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Animated.View>
    </Modal>
  );
};
