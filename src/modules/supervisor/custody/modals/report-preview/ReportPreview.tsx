import React, { useCallback, useMemo } from 'react';
import {
  Animated,
  FlatList,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustodyDayData, CustodyLogItem } from '../../../../../shared/services/custodyApi';
import { formatImageUrl } from '../../../../../services/api';
import { toArabicDigits } from '../../../../../utils/formatters';
import { ModuleErrorBoundary } from '../../../../../components/error-boundaries/ModuleErrorBoundary';
import { CoinovaHeaderBackdrop } from '../../../../../components/common/CoinovaHeaderBackdrop';
import { ahdaReportPreviewStyles as styles } from './styles';
import {
  REPORT_CATEGORIES,
  ReportPreviewFooterCard,
  ReportPreviewSummarySection,
} from './SummarySection';
import {
  buildReportPreviewFlatItems,
  ReportPreviewFlatItem,
  ReportPreviewRow,
} from './InvoicesSection';

interface AhdaReportPreviewModalProps {
  visible?: boolean;
  currentDay: CustodyDayData | null;
  selectedDate: string;
  currentUser: any;
  dayLogs?: CustodyLogItem[];
  effectiveOpeningBalance: number;
  colors: any;
  isDarkMode: boolean;
  loading?: boolean;
  onClose: () => void;
  onExportAndShare: () => void;
  onPreviewImage: (url: string) => void;
  onUpdateLedgerImage?: (imageUri: string) => void;
  topInset?: number;
  headerTranslateY?: Animated.Value;
  headerContentOpacity?: Animated.AnimatedInterpolation<number> | Animated.Value;
  onScroll?: (event: any) => void;
}

export const AhdaReportPreviewModal: React.FC<AhdaReportPreviewModalProps> = React.memo(({
  visible = true,
  currentDay,
  selectedDate,
  currentUser,
  dayLogs = [],
  effectiveOpeningBalance,
  colors,
  isDarkMode,
  loading = false,
  onClose,
  onExportAndShare,
  onPreviewImage,
  onUpdateLedgerImage,
  topInset: topInsetProp,
  headerTranslateY,
  headerContentOpacity,
  onScroll,
}) => {
  const insets = useSafeAreaInsets();

  const handlePickLedgerImage = useCallback(() => {
    Alert.alert(
      'صورة الدفتر اليومي',
      'اختر طريقة إرفاق أو استبدال صورة الدفتر اليومي للعهدة:',
      [
        {
          text: 'التقاط صورة بالكاميرا',
          onPress: async () => {
            try {
              const { status } = await ImagePicker.requestCameraPermissionsAsync();
              if (status !== 'granted') {
                Alert.alert('إذن مطلوب', 'يرجى السماح للتطبيق بالوصول للكاميرا');
                return;
              }
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.88,
              });
              if (!result.canceled && result.assets[0]?.uri) {
                let finalUri = result.assets[0].uri;
                try {
                  const manip = await manipulateAsync(finalUri, [], {
                    compress: 0.88,
                    format: SaveFormat.JPEG,
                  });
                  if (manip.uri) finalUri = manip.uri;
                } catch (_) {}
                onUpdateLedgerImage?.(finalUri);
              }
            } catch (err: any) {
              Alert.alert('خطأ', err?.message || 'فشل فتح الكاميرا');
            }
          },
        },
        {
          text: 'اختيار من معرض الصور',
          onPress: async () => {
            try {
              const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
              if (status !== 'granted') {
                Alert.alert('إذن مطلوب', 'يرجى السماح للتطبيق بالوصول للصور');
                return;
              }
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.88,
              });
              if (!result.canceled && result.assets[0]?.uri) {
                let finalUri = result.assets[0].uri;
                try {
                  const manip = await manipulateAsync(finalUri, [], {
                    compress: 0.88,
                    format: SaveFormat.JPEG,
                  });
                  if (manip.uri) finalUri = manip.uri;
                } catch (_) {}
                onUpdateLedgerImage?.(finalUri);
              }
            } catch (err: any) {
              Alert.alert('خطأ', err?.message || 'فشل فتح معرض الصور');
            }
          },
        },
        { text: 'إلغاء', style: 'cancel' },
      ],
      { cancelable: true }
    );
  }, [onUpdateLedgerImage]);

  const topInset = topInsetProp ?? Math.max(insets.top, Platform.OS === 'android' ? 24 : 20);
  const bottomInset = Math.max(insets.bottom, 12);
  const fgColor = isDarkMode ? '#f5f5f5' : '#212121';
  const supervisorName = currentUser?.name || currentUser?.username || 'ابراهيم محمود';
  const cleanDateStr = useMemo(() => toArabicDigits(selectedDate), [selectedDate]);

  const {
    effectiveOpening,
    addedAmount,
    totalExpenses,
    closingBalance,
    groupedCategories,
    flatItems,
  } = useMemo(() => {
    const opening = Number(effectiveOpeningBalance || currentDay?.opening_balance || 0);
    const custodyAddedLogs = dayLogs.filter(
      (log) => log.action_type === 'ADD_CUSTODY' || log.action_type === 'add' || log.action_type === 'custody_added'
    );
    const logsAddedSum = custodyAddedLogs.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const added = Number(currentDay?.added_amount || 0) > 0 ? Number(currentDay?.added_amount) : logsAddedSum;
    const validExpenses = (currentDay?.expenses || []).filter((e) => !e.is_excluded);
    const totalExp = validExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const closing = Number(opening + added - totalExp);

    const grouped = REPORT_CATEGORIES.map((cat) => {
      const catExpenses = validExpenses.filter((e) => e.category === cat.key);
      const catTotal = catExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
      return { ...cat, expenses: catExpenses, total: catTotal };
    }).filter((group) => group.expenses.length > 0);

    return {
      effectiveOpening: opening,
      addedAmount: added,
      totalExpenses: totalExp,
      closingBalance: closing,
      groupedCategories: grouped,
      flatItems: buildReportPreviewFlatItems(validExpenses, grouped),
    };
  }, [effectiveOpeningBalance, currentDay, dayLogs]);

  const fullLedgerUrl = useMemo(
    () => (currentDay?.ledger_image_url ? formatImageUrl(currentDay.ledger_image_url) : ''),
    [currentDay?.ledger_image_url]
  );

  const listHeader = useMemo(
    () => (
      <View
        style={{
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#e5e7eb',
          borderRadius: 10,
          paddingBottom: 16,
          overflow: 'hidden',
        }}
      >
        <ModuleErrorBoundary moduleName="ملخص تقرير العهدة">
          <ReportPreviewSummarySection
            supervisorName={supervisorName}
            cleanDateStr={cleanDateStr}
            effectiveOpening={effectiveOpening}
            addedAmount={addedAmount}
            totalExpenses={totalExpenses}
            closingBalance={closingBalance}
            groupedCategories={groupedCategories}
            colors={colors}
            isDarkMode={isDarkMode}
          />
        </ModuleErrorBoundary>

        <ModuleErrorBoundary moduleName="صورة الدفتر اليومي">
          {fullLedgerUrl ? (
            <View style={{ marginTop: 16, paddingHorizontal: 16 }}>
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#111827' }}>دفتر اليومية</Text>
                {onUpdateLedgerImage && (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row-reverse',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 6,
                      backgroundColor: '#f3f4f6',
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                    }}
                    onPress={handlePickLedgerImage}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="camera-reverse-outline" size={13} color="#111827" />
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#111827' }}>
                      تغيير الصورة
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={{
                  height: 240,
                  backgroundColor: '#f9fafb',
                  borderWidth: 1,
                  borderColor: '#e5e7eb',
                  borderRadius: 8,
                  overflow: 'hidden',
                  position: 'relative',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                activeOpacity={0.9}
                onPress={() => onPreviewImage(fullLedgerUrl)}
              >
                <ExpoImage
                  source={{ uri: fullLedgerUrl }}
                  style={styles.invoiceImg}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={0}
                  recyclingKey={fullLedgerUrl}
                />
                <View style={styles.imageOverlayBtn}>
                  <Ionicons name="scan-outline" size={13} color="#ffffff" />
                  <Text style={styles.imageOverlayText}>تكبير</Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : onUpdateLedgerImage ? (
            <View style={{ marginTop: 16, paddingHorizontal: 16 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#111827', textAlign: 'right', marginBottom: 8 }}>
                دفتر اليومية
              </Text>
              <TouchableOpacity
                style={[
                  styles.emptyLedgerBox,
                  { backgroundColor: '#f9fafb', borderColor: '#d1d5db' },
                ]}
                activeOpacity={0.75}
                onPress={handlePickLedgerImage}
              >
                <Ionicons name="camera-outline" size={22} color="#111827" />
                <Text style={[styles.emptyLedgerText, { color: '#111827' }]}>
                  إرفاق صورة دفتر اليومية
                </Text>
                <Text style={[styles.emptyLedgerSub, { color: '#6b7280' }]}>
                  تظهر الصورة في الصفحة الأولى من التقرير
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </ModuleErrorBoundary>
      </View>
    ),
    [
      colors,
      isDarkMode,
      supervisorName,
      cleanDateStr,
      effectiveOpening,
      addedAmount,
      totalExpenses,
      closingBalance,
      groupedCategories,
      fullLedgerUrl,
      onUpdateLedgerImage,
      handlePickLedgerImage,
      onPreviewImage,
    ]
  );

  const listFooter = useMemo(
    () => (
      <ReportPreviewFooterCard
        supervisorName={supervisorName}
        selectedDate={selectedDate}
      />
    ),
    [supervisorName, selectedDate]
  );

  const keyExtractor = useCallback((item: ReportPreviewFlatItem) => item.key, []);

  const renderItem = useCallback(
    ({ item }: { item: ReportPreviewFlatItem }) => (
      <ReportPreviewRow
        item={item}
        colors={colors}
        isDarkMode={isDarkMode}
        onPreviewImage={onPreviewImage}
      />
    ),
    [colors, isDarkMode, onPreviewImage]
  );

  if (!visible) return null;

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <FlatList
        data={flatItems}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        style={styles.scrollArea}
        contentContainerStyle={{
          paddingTop: topInset + 72 + 12,
          paddingHorizontal: 12,
          paddingBottom: bottomInset + 24,
        }}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={Platform.OS === 'android'}
      />

      {/* Collapsible Floating Page Header (Unified StatusBar + Header seamless Coinova gradient) */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 30,
          height: topInset + 72,
          paddingTop: topInset,
          backgroundColor: 'transparent',
          elevation: 0,
          transform: headerTranslateY ? [{ translateY: headerTranslateY }] : [],
        }}
      >
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <Animated.View
          style={{
            flex: 1,
            height: 72,
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            opacity: headerContentOpacity ?? 1,
          }}
        >
          <TouchableOpacity
            style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }}
            onPress={onClose}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="arrow-forward" size={24} color={fgColor} />
          </TouchableOpacity>

          <View style={{ flex: 1, alignItems: 'flex-end', marginHorizontal: 10 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: fgColor }} numberOfLines={1}>
              معاينة تقرير PDF
            </Text>
            <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textSecondary }} numberOfLines={1}>
              تاريخ: {cleanDateStr}
            </Text>
          </View>

          <TouchableOpacity
            style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', opacity: loading ? 0.6 : 1 }}
            onPress={onExportAndShare}
            disabled={loading}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            {loading ? (
              <ActivityIndicator size="small" color={fgColor} />
            ) : (
              <Ionicons name="share-social-outline" size={22} color={fgColor} />
            )}
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </View>
  );
});
