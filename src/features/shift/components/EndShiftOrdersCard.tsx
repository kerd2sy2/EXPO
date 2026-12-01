import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Image, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../types/delegate';
import { apiRequest } from '../../../services/api/apiClientCore';
import { formatImageUrl } from '../../../services/api';
import {
  AssignedAppEntry,
  MultiAppKey,
  normalizeAppKey,
} from '../../../utils/assignedAppsHelper';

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
  fuelCost: string;
  setFuelCost: (val: string) => void;
  ordersInputRef: React.RefObject<any>;
  fuelInputRef: React.RefObject<any>;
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
  fuelCost,
  setFuelCost,
  ordersInputRef,
  fuelInputRef,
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
  const softFill = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const purpleTint = isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#f3e8ff';
  const amberTint = isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7';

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
            flexDirection: rowDir,
            backgroundColor: softFill,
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
              flexDirection: rowDir,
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
            keyboardType="numeric"
            returnKeyType="next"
            onSubmitEditing={() => {
              if (isSingle || idx === assignedApps.length - 1) fuelInputRef.current?.focus?.();
            }}
          />
          <Text style={[local.inlineUnit, { color: colors.textSecondary }]}>
            {t.ordersUnit || 'طلب'}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[local.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Orders Section */}
      <View style={[local.sectionHead, { flexDirection: rowDir }]}>
        <View style={[local.iconCircle, { backgroundColor: purpleTint }]}>
          <MaterialCommunityIcons name="package-variant-closed" size={18} color="#7c3aed" />
        </View>
        <Text style={[local.sectionTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
          {t.ordersCountLabel || 'عدد الطلبات'}{' '}
          <Text style={{ color: '#ef4444' }}>*</Text>
        </Text>
      </View>

      {assignedApps.length > 0 ? (
        <View style={{ gap: 10 }}>
          {assignedApps.map((app, idx) => renderAppOrderRow(app, idx, assignedApps.length === 1))}
        </View>
      ) : (
        <View
          style={[
            local.compactRow,
            { flexDirection: rowDir, backgroundColor: softFill, borderColor: colors.border },
          ]}
        >
          <Text style={[local.identName, { color: colors.textSecondary, textAlign: alignTxt }]}>
            {t.ordersCountPlaceholder || 'إجمالي الطلبات'}
          </Text>
          <View
            style={[
              local.inlineInputWrap,
              { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.inputBorder },
            ]}
          >
            <TextInput
              ref={ordersInputRef}
              style={[local.inlineInput, { color: colors.textPrimary }]}
              placeholder="0"
              placeholderTextColor="#94a3b8"
              value={ordersCount}
              onChangeText={(raw) => setOrdersCount(cleanNumeric(raw))}
              keyboardType="numeric"
              returnKeyType="next"
              onSubmitEditing={() => fuelInputRef.current?.focus?.()}
            />
            <Text style={[local.inlineUnit, { color: colors.textSecondary }]}>
              {t.ordersUnit || 'طلب'}
            </Text>
          </View>
        </View>
      )}

      <View style={[local.divider, { backgroundColor: colors.border }]} />

      {/* Fuel Section (Integrated cleanly inside the same card) */}
      <View
        style={[
          local.compactRow,
          {
            flexDirection: rowDir,
            backgroundColor: softFill,
            borderColor: fuelCost.trim() ? '#f59e0b80' : colors.border,
          },
        ]}
      >
        <View style={[local.personSide, { flexDirection: rowDir }]}>
          <View style={[local.iconCircle, { backgroundColor: amberTint }]}>
            <MaterialCommunityIcons name="gas-station-outline" size={18} color="#d97706" />
          </View>
          <Text style={[local.identName, { color: colors.textPrimary, textAlign: alignTxt }]}>
            {t.fuelCostLabel || 'البنزين'}
          </Text>
        </View>

        <View
          style={[
            local.inlineInputWrap,
            {
              flexDirection: rowDir,
              backgroundColor: colors.card,
              borderColor: fuelCost.trim() ? '#f59e0b' : colors.inputBorder,
            },
          ]}
        >
          <TextInput
            ref={fuelInputRef}
            style={[local.inlineInput, { color: colors.textPrimary }]}
            placeholder="0"
            placeholderTextColor="#94a3b8"
            value={fuelCost}
            onChangeText={(raw) => setFuelCost(cleanNumeric(raw))}
            keyboardType="numeric"
            returnKeyType="done"
          />
          <Text style={[local.inlineUnit, { color: colors.textSecondary }]}>
            {t.sar || 'ر.س'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const local = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  sectionHead: { alignItems: 'center', gap: 9 },
  iconCircle: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flex: 1, fontSize: 14.5, fontWeight: '800' },
  compactRow: {
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  personSide: { flex: 1, minWidth: 0, alignItems: 'center', gap: 10 },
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
    width: 112,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.2,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  inlineInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    height: '100%',
  },
  inlineUnit: { fontSize: 11, fontWeight: '700' },
  divider: { height: 1, opacity: 0.65, marginVertical: 2 },
});
