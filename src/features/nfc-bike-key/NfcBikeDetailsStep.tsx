import React, { useMemo, useState } from 'react';
import { Animated, Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../types/delegate';
import { formatImageUrl } from '../../services/api';
import {
  DeliveryPlatformKey,
  NormalizedIdentifier,
  PLATFORM_LOGOS,
  getPlatformColor,
  getPlatformLabelAr,
} from '../../modules/supervisor/modals/edit-employee/helpers';
import { NfcBikeRecord, NfcCourierOption } from './nfcBikeKeyTypes';
import { SaudiBikePlate } from './SaudiBikePlate';
import { nfcBikeKeyStyles as styles } from './nfcBikeKeyStyles';

const PLATFORM_KEYS: DeliveryPlatformKey[] = ['keeta', 'hungerstation', 'ninja'];

export interface NfcSelectedAppEntry {
  appKey: DeliveryPlatformKey;
  code: string;
}

const getInitials = (name: string): string => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[parts.length - 1][0]}`;
};

interface NfcBikeDetailsStepProps {
  bike: NfcBikeRecord;
  courierPool: NfcCourierOption[];
  selectedCourier: NfcCourierOption;
  onSelectCourier: (driver: NfcCourierOption) => void;
  selectedApps: NfcSelectedAppEntry[];
  identifierByKey: Map<string, NormalizedIdentifier>;
  onToggleApp: (appKey: DeliveryPlatformKey) => void;
  onOpenIdentifierPicker: (appKey: DeliveryPlatformKey) => void;
  onRebindKeyToEmployee: (emp: NfcCourierOption) => Promise<void>;
  shakeAnim: Animated.Value;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  isEn: boolean;
}

export const NfcBikeDetailsStep: React.FC<NfcBikeDetailsStepProps> = ({
  bike,
  courierPool,
  selectedCourier,
  onSelectCourier,
  selectedApps,
  identifierByKey,
  onToggleApp,
  onOpenIdentifierPicker,
  onRebindKeyToEmployee,
  shakeAnim,
  colors,
  isDarkMode,
  isRTL,
  isEn,
}) => {
  const [courierDropdownOpen, setCourierDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [rebindOpen, setRebindOpen] = useState(false);
  const [rebindQuery, setRebindQuery] = useState('');

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#F5F5F5' : '#212121';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const orangePastel = isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';
  const purplePastel = isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe';
  const greenBg = isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7';

  const filterList = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return courierPool;
    return courierPool.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.employee_number || '').includes(q) ||
        String(c.key_number || '').includes(q) ||
        String(c.motorcycle_number || '').toLowerCase().includes(q)
    );
  };

  const filteredCouriers = useMemo(() => filterList(searchQuery), [courierPool, searchQuery]);
  const filteredRebindCouriers = useMemo(() => filterList(rebindQuery).slice(0, 15), [courierPool, rebindQuery]);

  const keyLabel = bike.keyNumber
    ? (isEn ? `Key #${bike.keyNumber}` : `مفتاح #${bike.keyNumber}`)
    : bike.bikeNumber;

  return (
    <>
      {/* Hero Card: Saudi License Plate + Clean Key Icon Badge */}
      <Animated.View
        style={[
          styles.plateCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            transform: [{ translateX: shakeAnim }],
          },
        ]}
      >
        <SaudiBikePlate
          digits={bike.plateDigits}
          letters={bike.plateLetters}
          isDarkMode={isDarkMode}
          scale={0.86}
        />

        <View style={[styles.keyStripRow, { flexDirection: rowDir }]}>
          <View
            style={[
              styles.keyBadge,
              { flexDirection: rowDir, backgroundColor: surfaceBg, borderColor: colors.border },
            ]}
          >
            <View style={[styles.keyIconWrap, { backgroundColor: orangePastel }]}>
              <Ionicons name="key-outline" size={15} color={iconInk} />
            </View>
            <Text style={[styles.keyBadgeTxt, { color: colors.textPrimary }]}>{keyLabel}</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              setRebindOpen((prev) => !prev);
              setRebindQuery('');
            }}
            style={[
              styles.rebindBtn,
              {
                flexDirection: rowDir,
                backgroundColor: rebindOpen ? orangePastel : surfaceBg,
                borderColor: rebindOpen ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons name="swap-horizontal-outline" size={14} color={rebindOpen ? colors.primary : iconInk} />
            <Text style={[styles.rebindBtnTxt, { color: rebindOpen ? colors.primary : colors.textSecondary }]}>
              {isEn ? 'Rebind Key' : 'تغيير ربط المفتاح'}
            </Text>
          </TouchableOpacity>
        </View>

        {rebindOpen && (
          <View style={{ width: '100%', gap: 8, marginTop: 2 }}>
            <View style={[styles.searchBox, { flexDirection: rowDir, backgroundColor: surfaceBg, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={17} color={colors.textSecondary} />
              <TextInput
                value={rebindQuery}
                onChangeText={setRebindQuery}
                placeholder={isEn ? 'Search employee name, # or plate...' : 'ابحث باسم الموظف أو رقم المفتاح...'}
                placeholderTextColor="#94a3b8"
                style={[styles.searchInput, { color: colors.textPrimary, textAlign }]}
              />
            </View>
            <ScrollView style={{ maxHeight: 210 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              <View style={{ gap: 6 }}>
                {filteredRebindCouriers.map((emp) => {
                  const isCurrent = emp.id === bike.defaultDriverId;
                  return (
                    <TouchableOpacity
                      key={emp.id}
                      activeOpacity={0.8}
                      onPress={async () => {
                        await onRebindKeyToEmployee(emp);
                        setRebindOpen(false);
                        setRebindQuery('');
                      }}
                      style={[
                        styles.courierOption,
                        {
                          flexDirection: rowDir,
                          backgroundColor: isCurrent ? orangePastel : surfaceBg,
                          borderColor: isCurrent ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View style={[styles.avatarCircle, { width: 34, height: 34, borderRadius: 17, backgroundColor: isCurrent ? colors.primary : colors.card }]}>
                        <Text style={[styles.avatarInitials, { fontSize: 12, color: isCurrent ? '#ffffff' : iconInk }]}>
                          {getInitials(emp.name)}
                        </Text>
                      </View>
                      <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                        <Text style={[styles.courierName, { fontSize: 13.5, color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                          {emp.name}
                        </Text>
                        {emp.motorcycle_number ? (
                          <Text style={[styles.courierSub, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                            {emp.motorcycle_number}
                          </Text>
                        ) : null}
                      </View>
                      {isCurrent && <Ionicons name="checkmark-circle" size={19} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}

        {bike.lastHandover ? (
          <View style={[styles.handoverLine, { flexDirection: rowDir, borderTopColor: colors.border }]}>
            <Text style={[styles.handoverLineTxt, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
              {isEn
                ? `Last: ${bike.lastHandover.handedOverRiyadhTime} • ${bike.lastHandover.supervisorName}`
                : `آخر تسليم: ${bike.lastHandover.handedOverRiyadhTime} — ${bike.lastHandover.supervisorName}`}
            </Text>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor:
                    bike.lastHandover.status === 'handed_over'
                      ? greenBg
                      : isDarkMode ? 'rgba(148,163,184,0.16)' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusPillTxt,
                  {
                    color:
                      bike.lastHandover.status === 'handed_over'
                        ? isDarkMode ? '#34d399' : '#15803d'
                        : colors.textSecondary,
                  },
                ]}
              >
                {bike.lastHandover.status === 'handed_over'
                  ? isEn ? 'Handed Over' : 'مسلّم حالياً'
                  : isEn ? 'Returned' : 'تم الاسترجاع'}
              </Text>
            </View>
          </View>
        ) : null}
      </Animated.View>

      {/* Card 1: Courier Dropdown (Default Pre-Selected, Changeable Anytime) */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.sectionHeader, { flexDirection: rowDir }]}>
          <View style={[styles.iconBox, { backgroundColor: orangePastel }]}>
            <Ionicons name="person-outline" size={18} color={iconInk} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {isEn ? 'Courier' : 'المندوب'}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setCourierDropdownOpen((prev) => !prev);
            setSearchQuery('');
          }}
          style={[
            styles.dropdownTrigger,
            {
              flexDirection: rowDir,
              backgroundColor: surfaceBg,
              borderColor: courierDropdownOpen ? colors.primary : colors.border,
            },
          ]}
        >
          <View style={[styles.avatarCircle, { backgroundColor: orangePastel }]}>
            <Text style={[styles.avatarInitials, { color: iconInk }]}>
              {getInitials(selectedCourier.name)}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.courierName, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
              {selectedCourier.name}
            </Text>
            <Text style={[styles.courierSub, { color: colors.textSecondary, textAlign }]}>
              {isEn ? 'Tap to change courier' : 'اضغط لاختيار مندوب آخر'}
            </Text>
          </View>
          <Ionicons
            name={courierDropdownOpen ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {courierDropdownOpen && (
          <View style={[styles.dropdownMenu, { backgroundColor: surfaceBg, borderColor: colors.border }]}>
            <View style={[styles.searchBox, { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={17} color={colors.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={isEn ? 'Search courier...' : 'ابحث باسم المندوب...'}
                placeholderTextColor="#94a3b8"
                style={[styles.searchInput, { color: colors.textPrimary, textAlign }]}
              />
            </View>

            <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              <View style={{ gap: 6 }}>
                {filteredCouriers.map((c) => {
                  const isPicked = selectedCourier.id === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      activeOpacity={0.8}
                      onPress={() => {
                        onSelectCourier(c);
                        setCourierDropdownOpen(false);
                        setSearchQuery('');
                      }}
                      style={[
                        styles.courierOption,
                        {
                          flexDirection: rowDir,
                          backgroundColor: isPicked ? orangePastel : colors.card,
                          borderColor: isPicked ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.avatarCircle,
                          {
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            backgroundColor: isPicked ? colors.primary : surfaceBg,
                          },
                        ]}
                      >
                        <Text style={[styles.avatarInitials, { fontSize: 12, color: isPicked ? '#ffffff' : iconInk }]}>
                          {getInitials(c.name)}
                        </Text>
                      </View>
                      <Text style={[styles.courierName, { flex: 1, fontSize: 13.5, color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                        {c.name}
                      </Text>
                      {isPicked && <Ionicons name="checkmark-circle" size={19} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}
      </View>

      {/* Card 2: Delivery Apps + Identifier Photo & Name */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.sectionHeader, { flexDirection: rowDir }]}>
          <View style={[styles.iconBox, { backgroundColor: purplePastel }]}>
            <Ionicons name="apps-outline" size={18} color={iconInk} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {isEn ? 'Apps & Identifiers' : 'التطبيقات والمعرّفات'}
          </Text>
        </View>

        <View style={[styles.appsRow, { flexDirection: rowDir }]}>
          {PLATFORM_KEYS.map((key) => {
            const active = selectedApps.some((a) => a.appKey === key);
            const appColor = getPlatformColor(key);
            const label = key === 'keeta' ? 'كيتا' : key === 'ninja' ? 'نينجا' : 'هنجر';
            return (
              <TouchableOpacity
                key={key}
                activeOpacity={0.78}
                onPress={() => onToggleApp(key)}
                style={[
                  styles.appChip,
                  {
                    flexDirection: rowDir,
                    backgroundColor: active ? appColor : surfaceBg,
                    borderColor: active ? appColor : colors.border,
                  },
                ]}
              >
                <Image source={PLATFORM_LOGOS[key]} style={styles.appLogo} resizeMode="contain" />
                <Text style={[styles.appChipTxt, { color: active ? '#ffffff' : colors.textPrimary }]}>
                  {label}
                </Text>
                <Ionicons
                  name={active ? 'checkmark-circle' : 'add-circle-outline'}
                  size={15}
                  color={active ? '#ffffff' : colors.textSecondary}
                />
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedApps.map((entry) => {
          const match =
            identifierByKey.get(`${entry.appKey}:${entry.code}`) ||
            identifierByKey.get(entry.code);
          const photoUri = match?.imageUrl ? formatImageUrl(match.imageUrl) : null;
          const displayName = match?.driverName || (entry.code ? entry.code : (isEn ? 'Select identifier' : 'اختر المعرّف'));

          return (
            <TouchableOpacity
              key={entry.appKey}
              activeOpacity={0.78}
              onPress={() => onOpenIdentifierPicker(entry.appKey)}
              style={[
                styles.identifierRow,
                {
                  flexDirection: rowDir,
                  backgroundColor: surfaceBg,
                  borderColor: entry.code ? colors.primary + '55' : colors.border,
                },
              ]}
            >
              <View style={{ position: 'relative' }}>
                {photoUri ? (
                  <ExpoImage
                    source={{ uri: photoUri }}
                    style={[styles.identifierAvatar, { borderColor: colors.border }]}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    recyclingKey={photoUri}
                    transition={150}
                  />
                ) : (
                  <View
                    style={[
                      styles.identifierAvatarFallback,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    <Image source={PLATFORM_LOGOS[entry.appKey]} style={{ width: 24, height: 24, borderRadius: 6 }} resizeMode="contain" />
                  </View>
                )}
                {photoUri && (
                  <Image
                    source={PLATFORM_LOGOS[entry.appKey]}
                    style={[styles.identifierPlatformBadge, { borderColor: colors.card }]}
                    resizeMode="contain"
                  />
                )}
              </View>

              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.courierName, { fontSize: 13.5, color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={[styles.courierSub, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                  {getPlatformLabelAr(entry.appKey)}
                </Text>
              </View>

              <View style={[styles.changeChip, { backgroundColor: orangePastel }]}>
                <Ionicons name="swap-horizontal-outline" size={14} color={colors.primary} />
                <Text style={[styles.changeChipTxt, { color: colors.primary }]}>
                  {entry.code ? (isEn ? 'Change' : 'تغيير') : (isEn ? 'Select' : 'اختيار')}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
};
