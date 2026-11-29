import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

interface CategoryItem {
  key: string;
  label: string;
  icon: string;
  color: string;
  bg: string;
}

interface AhdaSharedImageCategoryModalProps {
  visible: boolean;
  imageUri: string | null;
  categories: CategoryItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  onSelectCategory: (categoryKey: string) => void;
  onSelectLedger?: () => void;
  onClose: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const AhdaSharedImageCategoryModal: React.FC<AhdaSharedImageCategoryModalProps> = ({
  visible,
  imageUri,
  categories,
  colors,
  isDarkMode,
  onSelectCategory,
  onSelectLedger,
  onClose,
}) => {
  if (!visible || !imageUri) return null;
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const softSurface = isDarkMode ? '#18181b' : '#f8fafc';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        {/* Static non-clickable backdrop (Must use X or cancel button to close) */}
        <View style={StyleSheet.absoluteFill} />

        <View
          style={[
            styles.modalBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Top Row: Handle */}
          <View style={[styles.topControlRow, { justifyContent: 'center' }]}>
            <View style={styles.handleBar} />
          </View>

          {/* Header Row: Received image thumb + Title */}
          <View style={styles.headerRow}>
            <View style={styles.imageThumbBox}>
              <Image source={{ uri: imageUri }} style={styles.imageThumb} resizeMode="cover" />
              <View style={styles.checkBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#16a34a" />
              </View>
            </View>

            <View style={{ flex: 1, alignItems: 'flex-end', paddingRight: 10 }}>
              <View style={[styles.sharedBadge, { backgroundColor: softSurface, borderWidth: 1, borderColor: colors.border }]}>
                <Ionicons name="share-social-outline" size={12} color={iconInk} />
                <Text style={[styles.sharedBadgeText, { color: colors.textPrimary }]}>صورة مشاركة من الهاتف</Text>
              </View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                تحديد نوع الصورة المرفقة
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                اختر حفظها كدفتر اليومية أو حدد قسماً لتسجيل فاتورة
              </Text>
            </View>
          </View>

          {/* ── Daily Ledger Full-Width Button (صورة الدفتر اليومي بدون مبلغ أو بيانات) ── */}
          {onSelectLedger ? (
            <TouchableOpacity
              style={[styles.ledgerCardBtn, AAMS_BUTTON_GRADIENT]}
              onPress={onSelectLedger}
              activeOpacity={0.88}
            >
              <View style={styles.ledgerRightInfo}>
                <View style={styles.ledgerIconCircle}>
                  <Ionicons name="book-outline" size={18} color="#ffffff" />
                </View>
                <Text style={styles.ledgerBtnTitle}>صورة الدفتر اليومي للعهدة</Text>
              </View>
              <Ionicons name="chevron-back" size={18} color="rgba(255, 255, 255, 0.85)" />
            </TouchableOpacity>
          ) : null}

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: colors.textSecondary }]}>أو اختر قسم لتسجيل فاتورة</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          {/* Categories Grid */}
          <View style={styles.categoriesGrid}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.categoryBtn,
                  {
                    backgroundColor: softSurface,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => onSelectCategory(cat.key)}
                activeOpacity={0.75}
              >
                <View style={[styles.iconCircle, { backgroundColor: isDarkMode ? `${cat.color}28` : cat.bg }]}>
                  <Ionicons name={cat.icon as any} size={19} color={iconInk} />
                </View>
                <Text style={[styles.categoryLabel, { color: colors.textPrimary }]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Cancel button */}
          <TouchableOpacity
            style={[styles.cancelBtn, { borderColor: colors.border }]}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>
              إلغاء وتجاهل الصورة
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  topControlRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalCloseXBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleBar: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  imageThumbBox: {
    position: 'relative',
    width: 68,
    height: 68,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#ea580c',
  },
  imageThumb: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    bottom: 2,
    left: 2,
    backgroundColor: '#ffffff',
    borderRadius: 8,
  },
  sharedBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(4, 120, 87, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginBottom: 4,
  },
  sharedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ea580c',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
    textAlign: 'right',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'right',
  },
  ledgerCardBtn: {
    backgroundColor: '#ea580c',
    borderRadius: 14,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    shadowColor: '#ea580c',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  ledgerRightInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  ledgerIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ledgerBtnTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'right',
  },
  dividerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '600',
  },
  categoriesGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  categoryBtn: {
    width: '48.3%',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  cancelBtn: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
