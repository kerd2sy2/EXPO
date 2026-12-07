import React from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AAMS_BUTTON_GRADIENT } from '../../constants/delegateTheme';
import { CoinovaAmbientScrollWash, CoinovaHeaderBackdrop } from '../../components/common/CoinovaHeaderBackdrop';
import { HOME_HEADER_HEIGHT, useCollapsibleHomeHeader } from '../../hooks/app/useCollapsibleHomeHeader';
import { EmployeeIdentifierPickerOverlay } from '../../modules/supervisor/modals/edit-employee/IdentifierPickerOverlay';
import { NfcBikeKeyModalProps } from './nfcBikeKeyTypes';
import { SaudiBikePlate } from './SaudiBikePlate';
import { NfcBikeDetailsStep } from './NfcBikeDetailsStep';
import { useNfcBikeKeyController } from './useNfcBikeKeyController';
import { nfcBikeKeyStyles as styles } from './nfcBikeKeyStyles';

/**
 * Native full-screen NFC Bike-Key Page matching AAMS Supervisor sub-pages.
 */
export const NfcBikeKeyScreen: React.FC<NfcBikeKeyModalProps> = ({
  visible,
  onClose,
  mode = 'inspect',
  initialTagUid = null,
  onConfirmStartShift,
  onSaved,
  employees,
  currentEmployee,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
}) => {
  const insets = useSafeAreaInsets();
  const topInset = insets.top > 0 ? insets.top : Platform.OS === 'android' ? 24 : 0;
  const isEn = lang === 'en';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const fgColor = isDarkMode ? '#f5f5f5' : '#212121';
  const amberBg = isDarkMode ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb';
  const amberBorder = isDarkMode ? 'rgba(245, 158, 11, 0.35)' : '#fcd34d';

  const { headerTranslateY, headerContentOpacity, handleHomeScroll, resetHeader } =
    useCollapsibleHomeHeader('home');

  const ctrl = useNfcBikeKeyController({
    visible,
    onClose,
    mode,
    initialTagUid,
    onConfirmStartShift,
    onSaved,
    employees,
    currentEmployee,
    isEn,
    resetHeader,
  });

  if (!visible) return null;

  const noticeText =
    ctrl.scanNotice === 'native_missing'
      ? isEn
        ? 'Real NFC scanning requires a rebuilt Dev Build. Tap Simulate below to test.'
        : 'قارئ NFC الحقيقي يتطلب بناء تطبيق الأندرويد. يمكنك التجربة بالمحاكاة بالأسفل.'
      : ctrl.scanNotice === 'disabled'
        ? isEn ? 'NFC is turned off in device settings.' : 'ميزة NFC مغلقة في إعدادات الهاتف.'
        : ctrl.scanNotice === 'error'
          ? isEn ? 'Could not read tag. Hold steady and retry.' : 'تعذرت قراءة الكارت. قرّبه بثبات وأعد المحاولة.'
          : '';

  return (
    <View style={[styles.pageOverlay, { backgroundColor: colors.bg }]}>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: topInset + HOME_HEADER_HEIGHT + 12,
              paddingBottom: Math.max(insets.bottom, 20) + 24,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          onScroll={handleHomeScroll}
          scrollEventThrottle={16}
        >
          {!ctrl.bike ? (
            <>
              <View style={[styles.scanHeroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <SaudiBikePlate
                  digits="4821"
                  letters="أ ب ج"
                  isDarkMode={isDarkMode}
                  scale={0.84}
                  isScanning
                  pulseAnim={ctrl.pulseAnim}
                  accentColor={colors.primary}
                />
                <Text style={[styles.scanPrompt, { color: colors.textPrimary }]}>
                  {isEn ? 'Hold bike key near the back of your phone' : 'قرّب مفتاح الدباب من ظهر الهاتف'}
                </Text>
                <Text style={[styles.scanHint, { color: colors.textSecondary }]}>
                  {ctrl.scanNotice === 'listening'
                    ? isEn ? 'Listening for NFC tag...' : 'جاري انتظار تقريب المفتاح...'
                    : isEn ? 'Plate and courier details will appear automatically' : 'ستظهر لوحة الدباب وبيانات المندوب تلقائياً'}
                </Text>
              </View>

              {!!noticeText && (
                <View style={[styles.statusBanner, { flexDirection: rowDir, backgroundColor: amberBg, borderColor: amberBorder }]}>
                  <Ionicons name="information-circle-outline" size={18} color="#d97706" />
                  <Text style={[styles.statusBannerTxt, { color: isDarkMode ? '#fcd34d' : '#92400e', textAlign }]}>
                    {noticeText}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => void ctrl.handleSimulateCard()}
                style={[styles.secondaryBtn, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}
              >
                <MaterialCommunityIcons name="card-account-details-outline" size={18} color={fgColor} />
                <Text style={[styles.secondaryBtnTxt, { color: colors.textPrimary }]}>
                  {isEn ? 'Simulate Card Tap (Demo)' : 'محاكاة تقريب كارت للتجربة'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <NfcBikeDetailsStep
                bike={ctrl.bike}
                courierPool={ctrl.courierPool}
                selectedCourier={ctrl.activeCourier!}
                onSelectCourier={ctrl.setSelectedCourier}
                selectedApps={ctrl.selectedApps}
                identifierByKey={ctrl.identifierByKey}
                onToggleApp={ctrl.handleToggleApp}
                onOpenIdentifierPicker={(appKey) => {
                  ctrl.setIdSearch('');
                  ctrl.setManualId('');
                  ctrl.setIdPickerApp(appKey);
                }}
                onRebindKeyToEmployee={ctrl.handleRebindKeyToEmployee}
                shakeAnim={ctrl.shakeAnim}
                colors={colors}
                isDarkMode={isDarkMode}
                isRTL={isRTL}
                isEn={isEn}
              />

              <TouchableOpacity
                activeOpacity={0.86}
                disabled={!ctrl.canSave || ctrl.saving}
                onPress={() => void ctrl.handlePrimarySubmit()}
                style={[
                  styles.primaryBtn,
                  ctrl.canSave && !ctrl.saving
                    ? AAMS_BUTTON_GRADIENT
                    : { backgroundColor: isDarkMode ? '#27272a' : '#d6d3d1', opacity: 0.65 },
                  { flexDirection: rowDir },
                ]}
              >
                {ctrl.saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Ionicons name="key-outline" size={19} color="#ffffff" />
                )}
                <Text style={styles.primaryBtnTxt}>
                  {ctrl.saving
                    ? isEn ? 'Confirming...' : 'جاري تأكيد التسليم...'
                    : isEn ? 'Confirm Key Handover' : 'تأكيد تسليم المفتاح'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Collapsible Floating Header (matches SupervisorWorkspace sub-pages) */}
      <Animated.View
        style={[
          styles.headerAnimated,
          {
            top: 0,
            height: topInset + HOME_HEADER_HEIGHT,
            paddingTop: topInset,
            backgroundColor: 'transparent',
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <Animated.View style={{ flex: 1, opacity: headerContentOpacity }}>
          <View style={[styles.headerRow, { flexDirection: rowDir }]}>
            <TouchableOpacity
              activeOpacity={0.65}
              onPress={ctrl.handleClose}
              style={styles.headerIconBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={24} color={fgColor} />
            </TouchableOpacity>

            <View style={[styles.headerTitleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.headerTitle, { color: fgColor, textAlign }]} numberOfLines={1}>
                {isEn ? 'Bike Key (NFC)' : 'مفتاح الدباب'}
              </Text>
            </View>

            {ctrl.bike ? (
              <TouchableOpacity
                activeOpacity={0.65}
                onPress={ctrl.handleRescan}
                style={styles.headerIconBtn}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <MaterialCommunityIcons name="nfc-search-variant" size={22} color={fgColor} />
              </TouchableOpacity>
            ) : (
              <View style={styles.headerIconBtn} />
            )}
          </View>
        </Animated.View>
      </Animated.View>

      <EmployeeIdentifierPickerOverlay
        visible={Boolean(ctrl.idPickerApp)}
        loadingIdentifiers={ctrl.loadingIds}
        filteredIdentifiers={ctrl.pickerFilteredIds}
        applicationId={ctrl.selectedApps.find((a) => a.appKey === ctrl.idPickerApp)?.code || ''}
        modalAppFilter={ctrl.idPickerApp || 'keeta'}
        identifierSearchText={ctrl.idSearch}
        manualIdInput={ctrl.manualId}
        onChangeAppFilter={() => {}}
        onChangeSearch={ctrl.setIdSearch}
        onChangeManual={ctrl.setManualId}
        onSelectIdentifier={ctrl.handleSelectIdentifier}
        onApplyManual={ctrl.handleApplyManualIdentifier}
        onClose={() => ctrl.setIdPickerApp(null)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
      />
    </View>
  );
};

export const NfcBikeKeyModal = NfcBikeKeyScreen;
