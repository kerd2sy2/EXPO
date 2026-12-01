import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Image, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../types/delegate';
import { apiRequest } from '../../../services/api/apiClientCore';
import { formatImageUrl } from '../../../services/api';
import {
  AssignedAppEntry,
  getAppDisplayMeta,
  MultiAppKey,
  normalizeAppKey,
} from '../../../utils/assignedAppsHelper';
import { endShiftStyles as styles } from './endShiftStyles';

const KEETA_LOGO = require('../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../assets/images/platforms/HungerStation.png');

const getPlatformLogo = (key: MultiAppKey) => {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
};

interface MyIdentifierInfo {
  code: string;
  name: string;
  app_name: string;
  image_url?: string;
}

interface EndShiftOrdersCardProps {
  assignedApps: AssignedAppEntry[];
  ordersCount: string;
  setOrdersCount: (val: string) => void;
  appOrders: Record<string, string>;
  setAppOrders?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  ordersInputRef: React.RefObject<any>;
  ordersCardYRef: React.MutableRefObject<number>;
  onScrollToInput?: (yOffset: number) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
  t: any;
}

export const EndShiftOrdersCard: React.FC<EndShiftOrdersCardProps> = ({
  assignedApps,
  ordersCount,
  setOrdersCount,
  appOrders,
  setAppOrders,
  ordersInputRef,
  ordersCardYRef,
  onScrollToInput,
  colors,
  isDarkMode,
  isRTL,
  lang,
  t,
}) => {
  const [identList, setIdentList] = useState<MyIdentifierInfo[]>([]);

  useEffect(() => {
    let active = true;
    apiRequest('/work/my-identifiers')
      .then((res: { data?: MyIdentifierInfo[] }) => {
        if (active && Array.isArray(res?.data)) {
          setIdentList(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [assignedApps.length]);

  const resolveIdentifier = (app: AssignedAppEntry): MyIdentifierInfo | undefined => {
    const cleanId = (app.app_id || '').trim().toLowerCase();
    if (cleanId) {
      const exact = identList.find(
        (it) =>
          (it.code || '').trim().toLowerCase() === cleanId ||
          (it.name || '').trim().toLowerCase() === cleanId
      );
      if (exact) return exact;
    }
    return identList.find((it) => normalizeAppKey(it.app_name) === app.app_type);
  };

  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const purpleIconBg = isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe';
  const tileBg = isDarkMode ? 'rgba(255, 255, 255, 0.035)' : '#f8fafc';
  const rowDir = isRTL ? 'row-reverse' : 'row';

  const renderAccountRow = (app: AssignedAppEntry) => {
    const meta = getAppDisplayMeta(app.app_type, lang);
    const ident = resolveIdentifier(app);
    const personPhoto = formatImageUrl(ident?.image_url);
    const displayName = (ident?.name || '').trim() || (app.app_id ? `#${app.app_id}` : '');

    return (
      <View style={[local.accountRow, { flexDirection: rowDir }]}>
        <View style={local.avatarWrap}>
          <View
            style={[
              local.avatarCircle,
              {
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.07)' : '#e2e8f0',
                borderColor: colors.border,
              },
            ]}
          >
            {personPhoto ? (
              <Image source={{ uri: personPhoto }} style={local.avatarImg} resizeMode="cover" />
            ) : (
              <Ionicons name="person" size={19} color={colors.textSecondary} />
            )}
          </View>
          <View
            style={[
              local.platformBadge,
              { backgroundColor: colors.card, borderColor: colors.border },
              isRTL ? { left: -3 } : { right: -3 },
            ]}
          >
            <Image
              source={getPlatformLogo(app.app_type)}
              style={local.platformLogo}
              resizeMode="cover"
            />
          </View>
        </View>

        {displayName ? (
          <Text
            style={[
              local.identName,
              { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
            ]}
            numberOfLines={1}
          >
            {displayName}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <View
      onLayout={(e) => {
        ordersCardYRef.current = e.nativeEvent.layout.y;
      }}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={[styles.cardHeaderRow, { flexDirection: rowDir }]}>
        <View style={[styles.rowAligned, { flexDirection: rowDir }]}>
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
            const val = appOrders[app.app_type] || '';
            return (
              <View
                key={app.app_type}
                style={[
                  local.appTile,
                  {
                    backgroundColor: tileBg,
                    borderColor: val ? colors.primary + '66' : colors.border,
                  },
                ]}
              >
                {renderAccountRow(app)}
                <View
                  style={[
                    styles.modernInputBox,
                    {
                      backgroundColor: colors.card,
                      borderColor: val ? colors.primary : colors.inputBorder,
                      flexDirection: rowDir,
                    },
                  ]}
                >
                  <TextInput
                    ref={idx === 0 ? ordersInputRef : undefined}
                    style={[
                      styles.modernTextInput,
                      { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                    ]}
                    placeholder={t.ordersCountPlaceholder || 'عدد الطلبات'}
                    placeholderTextColor="#94a3b8"
                    value={val}
                    onChangeText={(raw) => {
                      const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
                      const clean = raw
                        .replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`)
                        .replace(/[^0-9]/g, '');
                      setAppOrders?.((prev) => ({ ...prev, [app.app_type]: clean }));
                    }}
                    keyboardType="numeric"
                    returnKeyType={idx === assignedApps.length - 1 ? 'done' : 'next'}
                    onFocus={() =>
                      onScrollToInput?.(Math.max(0, ordersCardYRef.current + idx * 116 - 20))
                    }
                  />
                  <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
                    <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>
                      {t.ordersUnit || 'طلب'}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {assignedApps.length === 1 ? renderAccountRow(assignedApps[0]) : null}
          <View
            style={[
              styles.modernInputBox,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.inputBorder,
                flexDirection: rowDir,
              },
            ]}
          >
            <TextInput
              ref={ordersInputRef}
              style={[
                styles.modernTextInput,
                { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
              ]}
              placeholder={t.ordersCountPlaceholder || 'عدد طلباتك'}
              placeholderTextColor="#94a3b8"
              value={ordersCount}
              onChangeText={setOrdersCount}
              keyboardType="numeric"
              returnKeyType="done"
              onFocus={() => onScrollToInput?.(-1)}
            />
            <View style={[styles.unitBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>
                {t.ordersUnit || 'طلب'}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const local = StyleSheet.create({
  appTile: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  accountRow: {
    alignItems: 'center',
    gap: 11,
  },
  avatarWrap: {
    position: 'relative',
    width: 40,
    height: 40,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  platformBadge: {
    position: 'absolute',
    bottom: -2,
    width: 19,
    height: 19,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  platformLogo: {
    width: 15,
    height: 15,
    borderRadius: 4,
  },
  identName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
});
