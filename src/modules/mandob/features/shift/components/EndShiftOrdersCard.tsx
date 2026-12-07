import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Image, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../../../types/delegate';
import { apiRequest } from '../../../../../services/api/apiClientCore';
import { formatImageUrl } from '../../../../../services/api';
import {
  AssignedAppEntry,
  MultiAppKey,
  normalizeAppKey,
} from '../../../../../utils/assignedAppsHelper';
import { endShiftStyles as styles } from './endShiftStyles';

const KEETA_LOGO = require('../../../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../../../assets/images/platforms/HungerStation.png');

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
  onScrollToInput,
  colors,
  isDarkMode,
  isRTL,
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

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const purpleIconBg = isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe';
  const rowBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';

  const cleanNumeric = (raw: string) => {
    const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return raw.replace(/[٠-٩]/g, (w) => `${arabicDigits.indexOf(w)}`).replace(/[^0-9]/g, '');
  };

  const renderAppOrderRow = (app: AssignedAppEntry, idx: number, isSingle: boolean) => {
    const ident = resolveIdentifier(app);
    const personPhoto = formatImageUrl(ident?.image_url);
    const displayName = (ident?.name || '').trim() || (app.app_id ? `#${app.app_id}` : '');
    const val = isSingle ? ordersCount : appOrders[app.app_type] || '';

    return (
      <View
        key={app.app_type}
        style={[
          local.compactRow,
          {
            backgroundColor: rowBg,
            borderColor: val ? colors.primary + '70' : colors.border,
          },
        ]}
      >
        <View style={[local.personSide, { flexDirection: rowDir }]}>
          <View style={local.avatarWrap}>
            <View
              style={[
                local.avatarCircle,
                {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
                  borderColor: colors.border,
                },
              ]}
            >
              {personPhoto ? (
                <Image source={{ uri: personPhoto }} style={local.avatarImg} resizeMode="cover" />
              ) : (
                <Ionicons name="person" size={18} color={colors.textSecondary} />
              )}
            </View>
            <View
              style={[
                local.platformBadge,
                { backgroundColor: colors.card, borderColor: colors.border },
                isRTL ? { left: -3 } : { right: -3 },
              ]}
            >
              <Image source={getPlatformLogo(app.app_type)} style={local.platformLogo} resizeMode="cover" />
            </View>
          </View>

          <Text
            style={[local.identName, { color: colors.textPrimary, textAlign: alignTxt }]}
            numberOfLines={1}
          >
            {displayName || (t.ordersCountLabel || 'الطلبات')}
          </Text>
        </View>

        <View
          style={[
            local.inlineInputWrap,
            {
              backgroundColor: colors.card,
              borderColor: val ? colors.primary : colors.inputBorder,
            },
          ]}
        >
          <TextInput
            ref={idx === 0 ? ordersInputRef : undefined}
            style={[local.inlineInput, { color: colors.textPrimary }]}
            placeholder="0"
            placeholderTextColor="#94a3b8"
            value={val}
            onChangeText={(raw) => {
              const clean = cleanNumeric(raw);
              if (isSingle) {
                setOrdersCount(clean);
              } else {
                setAppOrders?.((prev) => ({ ...prev, [app.app_type]: clean }));
              }
            }}
            onFocus={() => onScrollToInput?.(-1)}
            keyboardType="numeric"
            returnKeyType="done"
          />
          <View
            pointerEvents="none"
            style={[
              styles.unitBadge,
              { backgroundColor: colors.primaryLight },
              isRTL ? { left: 10 } : { right: 10 },
            ]}
          >
            <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>
              {t.ordersUnit || 'طلب'}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginBottom: 0 }]}>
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

      {assignedApps.length > 0 ? (
        <View style={{ gap: 10 }}>
          {assignedApps.map((app, idx) => renderAppOrderRow(app, idx, assignedApps.length === 1))}
        </View>
      ) : (
        <View
          style={[
            styles.modernInputBox,
            {
              backgroundColor: colors.inputBg,
              borderColor: ordersCount.trim() ? colors.primary : colors.inputBorder,
            },
          ]}
        >
          <TextInput
            ref={ordersInputRef}
            style={[styles.modernTextInput, { color: colors.textPrimary }]}
            placeholder={t.ordersCountPlaceholder || '0'}
            placeholderTextColor="#94a3b8"
            value={ordersCount}
            onChangeText={(raw) => setOrdersCount(cleanNumeric(raw))}
            onFocus={() => onScrollToInput?.(-1)}
            keyboardType="numeric"
            returnKeyType="done"
          />
          <View
            pointerEvents="none"
            style={[
              styles.unitBadge,
              { backgroundColor: colors.primaryLight },
              isRTL ? { left: 10 } : { right: 10 },
            ]}
          >
            <Text style={[styles.unitBadgeText, { color: colors.textPrimary }]}>
              {t.ordersUnit || 'طلب'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const local = StyleSheet.create({
  compactRow: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  personSide: { width: '100%', minWidth: 0, alignItems: 'center', gap: 10 },
  avatarWrap: { position: 'relative', width: 38, height: 38 },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  platformBadge: {
    position: 'absolute',
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  platformLogo: { width: 14, height: 14, borderRadius: 4 },
  identName: { flex: 1, fontSize: 13.5, fontWeight: '800' },
  inlineInputWrap: {
    width: '100%',
    height: 54,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  inlineInput: {
    width: '100%',
    height: '100%',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingVertical: 0,
    paddingHorizontal: 56,
    includeFontPadding: false,
  },
});
