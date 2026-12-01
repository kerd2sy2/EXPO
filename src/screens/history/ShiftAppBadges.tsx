import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Language, ThemeColors, WorkSession } from '../../types/delegate';
import {
  getAppDisplayMeta,
  MultiAppKey,
  normalizeAppKey,
  parseSessionAppOrders,
} from '../../utils/assignedAppsHelper';

const KEETA_LOGO = require('../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../assets/images/platforms/HungerStation.png');

export interface ResolvedShiftApp {
  key: MultiAppKey;
  label: string;
  color: string;
  orders: number;
  logo: any;
}

function getPlatformLogo(key: MultiAppKey): any {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
}

export function resolveShiftApps(
  session: WorkSession,
  fallbackAppKey?: MultiAppKey | null,
  lang: Language = 'ar'
): ResolvedShiftApp[] {
  const raw = parseSessionAppOrders(session, fallbackAppKey);
  if (raw.length === 0) return [];

  const merged = new Map<MultiAppKey, number>();
  for (const item of raw) {
    const k = normalizeAppKey(item.app_type);
    if (!k) continue;
    merged.set(k, (merged.get(k) || 0) + Math.max(0, Number(item.orders_count) || 0));
  }

  let entries = Array.from(merged.entries());
  if (entries.length > 1) {
    const withOrders = entries.filter(([, count]) => count > 0);
    if (withOrders.length > 0) entries = withOrders;
  }

  return entries.map(([key, orders]) => {
    const meta = getAppDisplayMeta(key, lang);
    return {
      key,
      label: meta.label,
      color: meta.color,
      orders,
      logo: getPlatformLogo(key),
    };
  });
}

interface ShiftHeaderAppBadgeProps {
  apps: ResolvedShiftApp[];
  isDarkMode: boolean;
  isRTL: boolean;
}

export const ShiftHeaderAppBadge: React.FC<ShiftHeaderAppBadgeProps> = ({
  apps,
  isDarkMode,
  isRTL,
}) => {
  if (apps.length === 0) return null;
  const rowDir = isRTL ? 'row-reverse' : 'row';

  if (apps.length === 1) {
    const app = apps[0];
    return (
      <View
        style={[
          styles.singlePill,
          {
            flexDirection: rowDir,
            backgroundColor: isDarkMode ? `${app.color}24` : `${app.color}18`,
            borderColor: isDarkMode ? `${app.color}55` : `${app.color}40`,
          },
        ]}
      >
        <Image source={app.logo} style={styles.pillLogo} resizeMode="cover" />
        <Text
          style={[
            styles.pillLabel,
            { color: isDarkMode ? '#f8fafc' : '#1e293b' },
          ]}
          numberOfLines={1}
        >
          {app.label}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.multiLogoGroup, { flexDirection: rowDir }]}>
      {apps.map((app) => (
        <View
          key={app.key}
          style={[
            styles.miniLogoWrap,
            {
              backgroundColor: isDarkMode ? `${app.color}26` : `${app.color}18`,
              borderColor: isDarkMode ? `${app.color}55` : `${app.color}45`,
            },
          ]}
        >
          <Image source={app.logo} style={styles.miniLogo} resizeMode="cover" />
        </View>
      ))}
    </View>
  );
};

interface ShiftMultiAppOrdersRowProps {
  apps: ResolvedShiftApp[];
  totalOrders: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const TOTAL_LABEL: Record<Language, string> = {
  ar: 'الإجمالي',
  en: 'Total',
  ur: 'کل',
  bn: 'মোট',
};

export const ShiftMultiAppOrdersRow: React.FC<ShiftMultiAppOrdersRowProps> = ({
  apps,
  totalOrders,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  if (apps.length === 0) return null;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const sumOrders = totalOrders > 0 ? totalOrders : apps.reduce((s, a) => s + a.orders, 0);

  return (
    <View style={[styles.breakdownWrap, { flexDirection: rowDir }]}>
      {apps.map((app) => (
        <View
          key={app.key}
          style={[
            styles.appChip,
            {
              flexDirection: rowDir,
              backgroundColor: isDarkMode ? `${app.color}1f` : `${app.color}14`,
              borderColor: isDarkMode ? `${app.color}45` : `${app.color}38`,
            },
          ]}
        >
          <Image source={app.logo} style={styles.chipLogo} resizeMode="cover" />
          <Text style={[styles.chipName, { color: colors.textSecondary }]} numberOfLines={1}>
            {app.label}
          </Text>
          <Text style={[styles.chipCount, { color: colors.textPrimary }]}>
            {app.orders}
          </Text>
        </View>
      ))}

      {apps.length >= 2 ? (
        <View
          style={[
            styles.totalChip,
            {
              flexDirection: rowDir,
              backgroundColor: isDarkMode ? 'rgba(225, 82, 0, 0.18)' : '#fff7ed',
              borderColor: isDarkMode ? 'rgba(225, 82, 0, 0.45)' : '#fed7aa',
            },
          ]}
        >
          <Text style={[styles.totalLbl, { color: isDarkMode ? '#fdba74' : '#9a3412' }]}>
            {TOTAL_LABEL[lang] || TOTAL_LABEL.ar}
          </Text>
          <Text style={[styles.totalCount, { color: '#ea580c' }]}>{sumOrders}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  singlePill: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillLogo: {
    width: 17,
    height: 17,
    borderRadius: 5,
  },
  pillLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  multiLogoGroup: {
    alignItems: 'center',
    gap: 4,
  },
  miniLogoWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  miniLogo: {
    width: 18,
    height: 18,
    borderRadius: 4,
  },
  breakdownWrap: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  appChip: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipLogo: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },
  chipName: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipCount: {
    fontSize: 13,
    fontWeight: '900',
  },
  totalChip: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  totalLbl: {
    fontSize: 11,
    fontWeight: '700',
  },
  totalCount: {
    fontSize: 13,
    fontWeight: '900',
  },
});
