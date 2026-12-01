import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, WorkSession } from '../../../types/delegate';
import { DelegateWithStatus } from '../services/supervisorApi';
import { apiRequest } from '../../../services/api/apiClientCore';
import { formatImageUrl } from '../../../services/api';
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

interface CachedIdentifier {
  code?: string;
  name?: string;
  app_name?: string;
  image_url?: string;
}

let cachedIdentList: CachedIdentifier[] | null = null;
let cachedAt = 0;
let inflightFetch: Promise<CachedIdentifier[]> | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function loadIdentifiersCached(): Promise<CachedIdentifier[]> {
  if (cachedIdentList && Date.now() - cachedAt < CACHE_TTL_MS) {
    return Promise.resolve(cachedIdentList);
  }
  if (inflightFetch) return inflightFetch;
  inflightFetch = apiRequest('/target/identifiers')
    .then((res: any) => {
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      cachedIdentList = list;
      cachedAt = Date.now();
      return list;
    })
    .catch(() => cachedIdentList || [])
    .finally(() => {
      inflightFetch = null;
    });
  return inflightFetch;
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
  const [identList, setIdentList] = useState<CachedIdentifier[]>(() => cachedIdentList || []);

  useEffect(() => {
    let active = true;
    loadIdentifiersCached().then((list) => {
      if (active && list.length > 0) setIdentList(list);
    });
    return () => {
      active = false;
    };
  }, []);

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

  const findIdentifier = (item: AppBreakdownRow): CachedIdentifier | undefined => {
    const cleanId = (item.appId || '').trim().toLowerCase();
    if (!cleanId) return undefined;
    return identList.find(
      (it) =>
        (it.code || '').trim().toLowerCase() === cleanId ||
        (it.name || '').trim().toLowerCase() === cleanId
    );
  };

  return (
    <View style={styles.wrap}>
      {rows.map((item) => {
        const ident = findIdentifier(item);
        const personPhoto = formatImageUrl(ident?.image_url);
        const displayName = (ident?.name || '').trim() || item.label;

        return (
          <View
            key={item.appKey}
            style={[
              styles.row,
              {
                flexDirection: rowDir,
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8fafc',
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.leftGroup, { flexDirection: rowDir }]}>
              <View style={styles.avatarWrap}>
                <View
                  style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {personPhoto ? (
                    <Image source={{ uri: personPhoto }} style={styles.avatarImg} resizeMode="cover" />
                  ) : (
                    <Ionicons name="person" size={16} color={colors.textSecondary} />
                  )}
                </View>
                <View
                  style={[
                    styles.logoBadge,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    isRTL ? { left: -3 } : { right: -3 },
                  ]}
                >
                  <Image source={item.logo} style={styles.logo} resizeMode="cover" />
                </View>
              </View>

              <Text
                style={[
                  styles.appName,
                  { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                ]}
                numberOfLines={1}
              >
                {displayName}
              </Text>
            </View>

            <View
              style={[
                styles.countPill,
                { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.2)' : '#dcfce7' },
              ]}
            >
              <Text style={styles.countText}>{item.orders} طلب</Text>
            </View>
          </View>
        );
      })}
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
    borderRadius: 12,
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
    gap: 10,
  },
  avatarWrap: {
    position: 'relative',
    width: 34,
    height: 34,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  logoBadge: {
    position: 'absolute',
    bottom: -2,
    width: 17,
    height: 17,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: {
    width: 13,
    height: 13,
    borderRadius: 3,
  },
  appName: {
    flex: 1,
    fontSize: 12.5,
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
