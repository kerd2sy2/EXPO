import React, { useMemo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { ThemeColors, WorkSession } from '../../../types/delegate';
import { DelegateWithStatus } from '../services/supervisorApi';
import {
  getAppDisplayMeta,
  MultiAppKey,
  normalizeAppKey,
  parseAssignedApps,
  parseSessionAppOrders,
} from '../../../utils/assignedAppsHelper';

const KEETA_LOGO = require('../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../assets/images/platforms/HungerStation.png');

function getPlatformLogo(key: MultiAppKey) {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
}

interface SessionAppOrdersBreakdownProps {
  session: WorkSession;
  empRecord?: DelegateWithStatus;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

interface AppBreakdownRow {
  appKey: MultiAppKey;
  label: string;
  color: string;
  appId: string;
  orders: number;
  logo: any;
}

export const SessionAppOrdersBreakdown: React.FC<SessionAppOrdersBreakdownProps> = React.memo(({
  session,
  empRecord,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rows = useMemo<AppBreakdownRow[]>(() => {
    const empSource = (session.employee as any) || (empRecord as any) || null;
    const assigned = parseAssignedApps(empSource);
    const idByApp = new Map<MultiAppKey, string>();
    assigned.forEach((a) => {
      if (a.app_id) idByApp.set(a.app_type, a.app_id);
    });

    const fallbackKey =
      assigned[0]?.app_type ||
      normalizeAppKey((session as any).application_type) ||
      normalizeAppKey(empRecord?.application_type) ||
      null;

    const rawItems = parseSessionAppOrders(session, fallbackKey);
    if (rawItems.length === 0) return [];

    const fallbackId = String(
      (session as any).application_id ||
        (session.employee as any)?.application_id ||
        empRecord?.application_id ||
        ''
    ).trim();

    const merged = new Map<MultiAppKey, { appId: string; orders: number }>();
    for (const item of rawItems) {
      const k = normalizeAppKey(item.app_type);
      if (!k) continue;
      const prev = merged.get(k);
      const resolvedId =
        String(item.app_id || '').trim() ||
        prev?.appId ||
        idByApp.get(k) ||
        (rawItems.length === 1 ? fallbackId : '');
      merged.set(k, {
        appId: resolvedId,
        orders: (prev?.orders || 0) + Math.max(0, Number(item.orders_count) || 0),
      });
    }

    return Array.from(merged.entries()).map(([appKey, data]) => {
      const meta = getAppDisplayMeta(appKey, 'ar');
      return {
        appKey,
        label: meta.label,
        color: meta.color,
        appId: data.appId,
        orders: data.orders,
        logo: getPlatformLogo(appKey),
      };
    });
  }, [session, empRecord]);

  if (rows.length === 0) return null;

  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <View style={styles.wrap}>
      {rows.map((item) => (
        <View
          key={item.appKey}
          style={[
            styles.row,
            {
              flexDirection: rowDir,
              backgroundColor: isDarkMode ? `${item.color}16` : `${item.color}12`,
              borderColor: isDarkMode ? `${item.color}40` : `${item.color}35`,
            },
          ]}
        >
          <View style={[styles.leftGroup, { flexDirection: rowDir }]}>
            <View style={[styles.logoBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Image source={item.logo} style={styles.logo} resizeMode="cover" />
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.appName, { color: colors.textPrimary }]} numberOfLines={1}>
                {item.label}
                {item.appId ? ` • #${item.appId}` : ''}
              </Text>
            </View>
          </View>

          <View style={[styles.countPill, { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.2)' : '#dcfce7' }]}>
            <Text style={styles.countText}>{item.orders} طلب</Text>
          </View>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
  },
  row: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leftGroup: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  logoBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: {
    width: 19,
    height: 19,
    borderRadius: 5,
  },
  appName: {
    fontSize: 12,
    fontWeight: '800',
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countText: {
    color: '#15803d',
    fontSize: 12,
    fontWeight: '900',
  },
});
