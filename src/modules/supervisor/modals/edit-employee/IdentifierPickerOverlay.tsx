import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { formatImageUrl } from '../../../../services/api';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import {
  NormalizedIdentifier,
  PLATFORM_LOGOS,
  DeliveryPlatformKey,
  normalizePlatformKey,
} from './helpers';
import { editEmployeeStyles as styles } from './styles';

interface EmployeeIdentifierPickerOverlayProps {
  visible: boolean;
  loadingIdentifiers: boolean;
  filteredIdentifiers: NormalizedIdentifier[];
  applicationId: string;
  modalAppFilter: string;
  identifierSearchText: string;
  manualIdInput: string;
  onChangeAppFilter: (appKey: string) => void;
  onChangeSearch: (v: string) => void;
  onChangeManual: (v: string) => void;
  onSelectIdentifier: (item: NormalizedIdentifier) => void;
  onApplyManual: (idValue: string) => void;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

const PLATFORM_TITLES: Record<DeliveryPlatformKey, string> = {
  keeta: 'معرفات كيتا',
  ninja: 'معرفات نينجا',
  hungerstation: 'معرفات هنقرستيشن',
};

/** Stable fixed-height bottom sheet modal for selecting a platform identifier with toggleable search. */
export const EmployeeIdentifierPickerOverlay: React.FC<EmployeeIdentifierPickerOverlayProps> = ({
  visible,
  loadingIdentifiers,
  filteredIdentifiers,
  applicationId,
  modalAppFilter,
  identifierSearchText,
  onChangeSearch,
  onSelectIdentifier,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShowSearch(false);
    }
  }, [visible]);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const inputBg = isDarkMode ? '#1e293b' : '#f8fafc';
  const normPlatform = normalizePlatformKey(modalAppFilter);
  const activePlatform: DeliveryPlatformKey =
    normPlatform !== 'unassigned' ? normPlatform : 'keeta';
  const platformLogo = PLATFORM_LOGOS[activePlatform];
  const headerTitle = PLATFORM_TITLES[activePlatform];

  const handleToggleSearch = () => {
    if (showSearch) {
      onChangeSearch('');
      setShowSearch(false);
    } else {
      setShowSearch(true);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ModuleErrorBoundary moduleName="EmployeeIdentifierPickerOverlay" colors={colors}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TouchableOpacity style={styles.backdropDismiss} activeOpacity={1} onPress={onClose} />

          <View
            style={{
              height: '72%',
              backgroundColor: colors.card,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderTopWidth: 1,
              borderColor: colors.border,
              paddingBottom: Platform.OS === 'ios' ? 24 : 12,
              overflow: 'hidden',
            }}
          >
            {/* Drag Handle */}
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.border,
                alignSelf: 'center',
                marginTop: 10,
                marginBottom: 4,
              }}
            />

            {/* Header with Platform Logo + Title + Search Toggle Icon */}
            <View
              style={[
                styles.pickerModalHeader,
                { borderBottomColor: colors.border, flexDirection: rowDir, paddingTop: 8 },
              ]}
            >
              <Image
                source={platformLogo}
                style={{ width: 38, height: 38, borderRadius: 11 }}
                resizeMode="contain"
              />

              <View style={[styles.pickerModalTitleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.pickerModalTitle, { color: colors.textPrimary }]}>
                  {headerTitle}
                </Text>
                <Text style={[styles.pickerModalSubtitle, { color: colors.textSecondary }]}>
                  اختر المعرف لربطه بالموظف
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleToggleSearch}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  backgroundColor: showSearch ? colors.primary : isDarkMode ? '#1e293b' : '#f1f5f9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={showSearch ? 'close' : 'search-outline'}
                  size={19}
                  color={showSearch ? '#ffffff' : colors.textPrimary}
                />
              </TouchableOpacity>
            </View>

            {/* Toggleable Search Input */}
            {showSearch && (
              <View style={styles.pickerModalSearchWrap}>
                <View
                  style={[
                    styles.searchBarInner,
                    { backgroundColor: inputBg, borderColor: colors.primary + '55', flexDirection: rowDir },
                  ]}
                >
                  <Ionicons name="search" size={18} color={colors.primary} />
                  <TextInput
                    style={[
                      styles.pickerModalSearchInput,
                      { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                    ]}
                    value={identifierSearchText}
                    onChangeText={onChangeSearch}
                    placeholder="ابحث بالاسم أو رقم المعرف..."
                    placeholderTextColor={colors.textSecondary}
                    autoFocus
                  />
                  {identifierSearchText ? (
                    <TouchableOpacity
                      onPress={() => onChangeSearch('')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            )}

            {/* Stable FlatList (no height jumping) */}
            {loadingIdentifiers ? (
              <View style={[styles.emptySearchWrap, { flex: 1 }]}>
                <ActivityIndicator size="small" color="#10b981" />
                <Text style={[styles.emptySearchSub, { color: colors.textSecondary, marginTop: 8 }]}>
                  جاري تحميل المعرفات...
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredIdentifiers}
                keyExtractor={(item) => item.id}
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 16 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={7}
                ListEmptyComponent={
                  <View style={styles.emptySearchWrap}>
                    <Ionicons name="folder-open-outline" size={36} color={colors.textSecondary} />
                    <Text style={[styles.emptySearchTitle, { color: colors.textPrimary }]}>
                      لا توجد معرفات مطابقة
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const selectedVal = item.code || item.driverName;
                  const isSelected =
                    applicationId === selectedVal ||
                    (item.code && applicationId === item.code) ||
                    (item.driverName && applicationId === item.driverName);
                  const ownerImg = formatImageUrl(item.imageUrl);
                  const isPrimary = item.accountStatus === 'PRIMARY';
                  const isSuspended = item.accountStatus === 'SUSPENDED_PERM';

                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerCardItem,
                        {
                          backgroundColor: isSelected ? '#10b98112' : isDarkMode ? '#1e293b60' : '#f8fafc',
                          borderColor: isSelected ? '#10b981' : colors.border,
                          flexDirection: rowDir,
                          gap: 10,
                        },
                      ]}
                      onPress={() => onSelectIdentifier(item)}
                      activeOpacity={0.75}
                    >
                      <View
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          overflow: 'hidden',
                          backgroundColor: colors.primary + '16',
                          borderWidth: 1.5,
                          borderColor: isSelected ? '#10b981' : colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {ownerImg ? (
                          <Image source={{ uri: ownerImg }} style={{ width: 44, height: 44 }} resizeMode="cover" />
                        ) : (
                          <Ionicons name="person" size={20} color={colors.primary} />
                        )}
                      </View>

                      <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                        <Text
                          style={[styles.idCardCodeText, { color: colors.textPrimary, fontSize: 14 }]}
                          numberOfLines={1}
                        >
                          {item.driverName || item.code}
                        </Text>

                        <View style={[styles.cardMetaRow, { flexDirection: rowDir, flexWrap: 'wrap' }]}>
                          {item.code ? (
                            <View style={[styles.miniMetaBadge, { backgroundColor: colors.primary + '16' }]}>
                              <Text style={[styles.miniMetaText, { color: colors.primary, fontWeight: '800' }]}>
                                #{item.code}
                              </Text>
                            </View>
                          ) : null}
                          {isPrimary ? (
                            <View style={[styles.miniMetaBadge, { backgroundColor: '#16a34a20' }]}>
                              <Text style={[styles.miniMetaText, { color: '#16a34a', fontWeight: '800' }]}>
                                رئيسية
                              </Text>
                            </View>
                          ) : null}
                          {isSuspended ? (
                            <View style={[styles.miniMetaBadge, { backgroundColor: '#ef444418' }]}>
                              <Text style={[styles.miniMetaText, { color: '#ef4444' }]}>موقوف</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>

                      <View
                        style={[
                          styles.checkCircle,
                          {
                            backgroundColor: isSelected ? '#10b981' : 'transparent',
                            borderWidth: isSelected ? 0 : 1.5,
                            borderColor: isSelected ? '#10b981' : colors.border,
                          },
                        ]}
                      >
                        {isSelected && <Ionicons name="checkmark" size={16} color="#ffffff" />}
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </ModuleErrorBoundary>
    </Modal>
  );
};
