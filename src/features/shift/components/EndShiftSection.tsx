import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, PreviewPhotoData, WorkSession, Language } from '../../../types/delegate';
import { AssignedAppEntry, getAppDisplayMeta, MultiAppKey } from '../../../utils/assignedAppsHelper';

const KEETA_LOGO = require('../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../assets/images/platforms/HungerStation.png');

const getPlatformLogo = (key: MultiAppKey) => {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
};
import { endShiftStyles as styles } from './endShiftStyles';

interface EndShiftSectionProps {
  activeSession: WorkSession;
  elapsedTime?: string;
  formatTimeStr?: (iso?: string) => string;
  isExemptOdometer: boolean;
  startKmNum: number;
  endKm: string;
  setEndKm: (val: string) => void;
  endKmImage: string | null;
  ordersCount: string;
  setOrdersCount: (val: string) => void;
  assignedApps?: AssignedAppEntry[];
  appOrders?: Record<string, string>;
  setAppOrders?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  fuelCost: string;
  setFuelCost: (val: string) => void;
  endNotes: string;
  setEndNotes: (val: string) => void;
  totalApprovedOrdersCount?: number;
  monthlyTarget?: number;
  calculatedDistance: number;
  canEndShift: boolean;
  submitting: boolean;
  onTakeOdometerPhoto: (type: 'start' | 'end') => Promise<void>;
  onEndShift: () => Promise<void>;
  onCheckHighDistance?: (val?: string) => void;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  onScrollToInput?: (yOffset: number) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
  t: any;
}

export const EndShiftSection: React.FC<EndShiftSectionProps> = ({
  isExemptOdometer,
  startKmNum,
  endKm,
  setEndKm,
  endKmImage,
  ordersCount,
  setOrdersCount,
  assignedApps = [],
  appOrders = {},
  setAppOrders,
  fuelCost,
  setFuelCost,
  endNotes,
  setEndNotes,
  totalApprovedOrdersCount = 0,
  monthlyTarget = 460,
  calculatedDistance,
  canEndShift,
  submitting,
  onTakeOdometerPhoto,
  onEndShift,
  onCheckHighDistance,
  onPreviewPhoto,
  onScrollToInput,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
  t,
}) => {
  const ordersInputRef = useRef<any>(null);
  const fuelInputRef = useRef<any>(null);
  const ordersCardYRef = useRef<number>(0);

  useEffect(() => {
    if (!isExemptOdometer) return;
    const timer = setTimeout(() => {
      ordersInputRef.current?.focus?.();
    }, 180);
    return () => clearTimeout(timer);
  }, [isExemptOdometer]);

  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const orangeIconBg = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';
  const purpleIconBg = isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe';
  const amberIconBg = isDarkMode ? 'rgba(234, 179, 8, 0.16)' : '#fef3c7';

  return (
    <View>
      {/* 1. End KM & Photo Card (Only when odometer is active) */}
      {isExemptOdometer ? null : (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.cardHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={[styles.rowAligned, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.fieldIconBox, { backgroundColor: orangeIconBg }]}>
                <Ionicons name="speedometer-outline" size={18} color={iconInk} />
              </View>
              <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  {t.endKmInputLabel || (isRTL ? 'عداد النهاية' : 'End Odometer')}{' '}
                  <Text style={{ color: '#ef4444', fontWeight: '900' }}>*</Text>
                </Text>
                {startKmNum > 0 ? (
                  <Text style={[styles.startRefText, { color: colors.textSecondary, marginTop: 2 }]}>
                    {t.startKmLabel || 'عداد البداية'}: {startKmNum.toLocaleString('en-US')} {t.km || 'كم'}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={[styles.modernInputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <TextInput
              style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
              placeholder={t.endKmPlaceholder || (isRTL ? 'اكتب قراءة عداد النهاية...' : 'Enter end KM...')}
              placeholderTextColor="#94a3b8"
              value={endKm}
              onChangeText={(val) => {
                const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
                setEndKm(val.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`));
              }}
              keyboardType="numeric"
              returnKeyType="next"
              onBlur={() => onCheckHighDistance?.(endKm)}
              onSubmitEditing={() => {
                onCheckHighDistance?.(endKm);
                ordersInputRef.current?.focus?.();
              }}
              onFocus={() => onScrollToInput?.(40)}
            />
            <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.km || 'كم'}</Text>
            </View>
          </View>

          {calculatedDistance > 0 ? (
            <View
              style={[
                styles.distanceBadge,
                {
                  backgroundColor:
                    calculatedDistance > 600
                      ? isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2'
                      : 'rgba(249, 115, 22, 0.12)',
                  borderColor: calculatedDistance > 600 ? '#ef4444' : '#fb923c',
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Ionicons
                name={calculatedDistance > 600 ? 'alert-circle' : 'navigate-circle'}
                size={16}
                color={calculatedDistance > 600 ? '#ef4444' : '#ea580c'}
              />
              <Text
                style={[
                  styles.distanceBadgeText,
                  { color: calculatedDistance > 600 ? '#ef4444' : isDarkMode ? '#fb923c' : '#c2410c' },
                ]}
              >
                {t.calculatedDistLabel || 'المسافة المقطوعة'}: {calculatedDistance} {t.km || 'كم'}
                {calculatedDistance > 600 ? (isRTL ? ' (أكبر من 600 كم)' : ' (> 600 km)') : ''}
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: 14 }}>
            <Text style={[styles.photoSectionLabel, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.endKmPhotoLabel || 'صورة عداد النهاية'}{' '}
              <Text style={{ color: '#ef4444', fontWeight: '900' }}>*</Text>
            </Text>

            {endKmImage ? (
              <View style={[styles.photoPreviewCard, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => onPreviewPhoto({ url: endKmImage, title: t.endKmPhotoLabel })}
                  style={styles.photoPreviewTouch}
                >
                  <Image source={{ uri: endKmImage }} style={styles.photoPreviewImage} resizeMode="cover" />
                  <View style={[styles.photoZoomBadge, isRTL ? { left: 10 } : { right: 10 }]}>
                    <Ionicons name="expand-outline" size={14} color="#ffffff" />
                    <Text style={styles.photoZoomText}>{t.tapToViewPhoto || (isRTL ? 'معاينة مكبرة' : 'Preview')}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.photoRetakeButton,
                    isRTL ? { right: 10 } : { left: 10 },
                    { backgroundColor: isDarkMode ? 'rgba(20, 20, 22, 0.92)' : 'rgba(255, 255, 255, 0.96)' },
                  ]}
                  onPress={() => onTakeOdometerPhoto('end')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera-reverse-outline" size={16} color={iconInk} />
                  <Text style={[styles.photoRetakeText, { color: iconInk }]}>
                    {t.retakePhoto || (isRTL ? 'إعادة التصوير' : 'Retake')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.cameraCard, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
                onPress={() => onTakeOdometerPhoto('end')}
                activeOpacity={0.8}
              >
                <View style={[styles.cameraIconWrap, { backgroundColor: orangeIconBg }]}>
                  <Ionicons name="camera" size={24} color={iconInk} />
                </View>
                <Text style={[styles.cameraTitle, { color: colors.textPrimary }]}>
                  {t.captureCamera || 'فتح الكاميرا وتصوير العداد'}
                </Text>
                <Text style={[styles.cameraSubtitle, { color: colors.textSecondary }]}>
                  {t.odometerGuideSub || 'وجّه الكاميرا نحو شاشة العداد وتأكد من وضوح الأرقام'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* 2. Orders Count Card (*) — Per-App Inputs when Multi-App, Single Input otherwise */}
      <View
        onLayout={(e) => {
          ordersCardYRef.current = e.nativeEvent.layout.y;
        }}
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <View style={[styles.cardHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.rowAligned, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={[styles.fieldIconBox, { backgroundColor: purpleIconBg }]}>
              <MaterialCommunityIcons name="package-variant-closed" size={18} color={iconInk} />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t.ordersCountLabel || 'عدد الطلبات المنجزة'}{' '}
              <Text style={{ color: '#ef4444', fontWeight: '900' }}>*</Text>
            </Text>
          </View>
        </View>

        {assignedApps.length > 1 ? (
          <View style={{ gap: 12 }}>
            {assignedApps.map((app, idx) => {
              const meta = getAppDisplayMeta(app.app_type, lang);
              const val = appOrders[app.app_type] || '';
              return (
                <View key={app.app_type} style={{ gap: 6 }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                      <View
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 8,
                          backgroundColor: isDarkMode ? `${meta.color}26` : `${meta.color}18`,
                          borderWidth: 1,
                          borderColor: `${meta.color}45`,
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        <Image source={getPlatformLogo(app.app_type)} style={{ width: 20, height: 20, borderRadius: 5 }} resizeMode="cover" />
                      </View>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textPrimary }}>
                        {lang === 'en' ? `${meta.label} Orders` : `طلبات ${meta.label}`}
                      </Text>
                    </View>
                    {app.app_id ? (
                      <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: `${meta.color}1a` }}>
                        <Text style={{ fontSize: 11.5, fontWeight: '800', color: meta.color }}>#{app.app_id}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View
                    style={[
                      styles.modernInputBox,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: val ? meta.color : colors.inputBorder,
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                      },
                    ]}
                  >
                    <TextInput
                      ref={idx === 0 ? ordersInputRef : undefined}
                      style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                      placeholder={lang === 'en' ? `Enter ${meta.label} orders...` : `أدخل طلبات ${meta.label}...`}
                      placeholderTextColor="#94a3b8"
                      value={val}
                      onChangeText={(raw) => {
                        const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
                        const clean = raw.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`).replace(/[^0-9]/g, '');
                        setAppOrders?.((prev) => ({ ...prev, [app.app_type]: clean }));
                      }}
                      keyboardType="numeric"
                      returnKeyType={idx === assignedApps.length - 1 ? 'next' : 'next'}
                      onSubmitEditing={() => {
                        if (idx === assignedApps.length - 1) fuelInputRef.current?.focus?.();
                      }}
                      onFocus={() =>
                        onScrollToInput?.(Math.max(0, ordersCardYRef.current + idx * 68 - 20))
                      }
                    />
                    <View style={[styles.unitBadge, { backgroundColor: meta.color + '20' }]}>
                      <Text style={[styles.unitBadgeText, { color: meta.color }]}>{t.ordersUnit || 'طلب'}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {assignedApps.length === 1 ? (() => {
              const singleApp = assignedApps[0];
              const meta = getAppDisplayMeta(singleApp.app_type, lang);
              return (
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 7,
                        backgroundColor: isDarkMode ? `${meta.color}26` : `${meta.color}18`,
                        borderWidth: 1,
                        borderColor: `${meta.color}45`,
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <Image source={getPlatformLogo(singleApp.app_type)} style={{ width: 18, height: 18, borderRadius: 4 }} resizeMode="cover" />
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>{meta.label}</Text>
                  </View>
                  {singleApp.app_id ? (
                    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: `${meta.color}1a` }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: meta.color }}>#{singleApp.app_id}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })() : null}
            <View style={[styles.modernInputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <TextInput
                ref={ordersInputRef}
                style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                placeholder={t.ordersCountPlaceholder || 'عدد طلباتك'}
                placeholderTextColor="#94a3b8"
                value={ordersCount}
                onChangeText={setOrdersCount}
                keyboardType="numeric"
                returnKeyType="next"
                onSubmitEditing={() => fuelInputRef.current?.focus?.()}
                onFocus={() => onScrollToInput?.(-1)}
              />
              <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.ordersUnit || 'طلب'}</Text>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* 3. Fuel Cost Card */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.cardHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.rowAligned, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={[styles.fieldIconBox, { backgroundColor: amberIconBg }]}>
              <MaterialCommunityIcons name="gas-station-outline" size={18} color={iconInk} />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t.fuelCostLabel || 'تكلفة الوقود (ر.س)'}
            </Text>
          </View>
        </View>

        <View style={[styles.modernInputBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <TextInput
            ref={fuelInputRef}
            style={[styles.modernTextInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
            placeholder={t.fuelCostPlaceholder || 'استهلاك البنزين'}
            placeholderTextColor="#94a3b8"
            value={fuelCost}
            onChangeText={setFuelCost}
            keyboardType="numeric"
            returnKeyType="done"
            onFocus={() =>
              onScrollToInput?.(
                assignedApps.length > 1
                  ? Math.max(0, ordersCardYRef.current + assignedApps.length * 70)
                  : -1
              )
            }
          />
          <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
            <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>{t.sar || 'ر.س'}</Text>
          </View>
        </View>
      </View>

      {/* 4. Standalone Confirm End Shift Button */}
      <TouchableOpacity
        style={[
          styles.actionSubmitBtn,
          {
            backgroundColor: canEndShift ? '#ef4444' : isDarkMode ? '#27272a' : '#d6d3d1',
            opacity: canEndShift && !submitting ? 1 : 0.65,
          },
        ]}
        onPress={onEndShift}
        disabled={!canEndShift || submitting}
        activeOpacity={0.85}
      >
        {submitting ? (
          <View style={[styles.btnRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <ActivityIndicator color="#ffffff" size="small" />
            <Text style={[styles.btnText, { marginHorizontal: 8 }]}>
              {t.savingEndBtn || 'جاري إنهاء الدوام وحفظ البيانات...'}
            </Text>
          </View>
        ) : (
          <View style={[styles.btnRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Ionicons name="stop" size={19} color="#ffffff" />
            <Text style={styles.btnText}>{t.confirmEndBtn || 'إنهاء الدوام وإرسال البيانات'}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};
