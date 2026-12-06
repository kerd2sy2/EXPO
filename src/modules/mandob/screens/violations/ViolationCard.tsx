import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, Language } from '../../../../types/delegate';
import { DelegateViolation } from '../../../../services/api';
import { formatBikePlateForDisplay } from '@shared/utils/plateUtils';
import {
  formatViolationDate,
  getViolationStatusBadge,
  isPenaltyViolation,
  translateViolationReason,
} from './violationsHelpers';
import { violationsStyles as styles } from './violationsStyles';

interface ViolationCardProps {
  item: DelegateViolation;
  onPress?: (item: DelegateViolation) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang: Language;
}

function formatCardTime(iso?: string, lang: Language = 'ar'): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const locale =
      lang === 'ar' ? 'ar-SA' : lang === 'bn' ? 'bn-BD' : lang === 'ur' ? 'ur-PK' : 'en-US';
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const ViolationCard: React.FC<ViolationCardProps> = ({
  item,
  onPress,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang,
}) => {
  const badge = getViolationStatusBadge(item.status, isDarkMode, t);
  const amount = Number(item.amount || 0);
  const paid =
    item.paid_amount !== undefined
      ? Number(item.paid_amount)
      : item.status === 'DEDUCTED' || item.status === 'PAID'
        ? amount
        : 0;
  const remaining = Math.max(0, amount - paid);
  const progressPct =
    amount > 0 ? Math.min(100, Math.round((paid / amount) * 100)) : 0;
  const isPenalty = isPenaltyViolation(item.reason, (item as any).record_type);
  const dateText = formatViolationDate(item.violation_date, lang);
  const timeText = formatCardTime(item.created_at, lang);
  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => onPress?.(item)}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      {/* 1. Header: Icon + Reason + Complaint/Violation Number underneath */}
      <View style={[styles.cardTopRow, { flexDirection: rowDir }]}>
        <View style={[styles.reasonWrap, { flexDirection: rowDir }]}>
          <View
            style={[
              styles.reasonIconBox,
              {
                backgroundColor: isPenalty
                  ? isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7'
                  : isDarkMode ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2',
              },
            ]}
          >
            <Ionicons
              name={isPenalty ? 'alert-circle-outline' : 'warning-outline'}
              size={19}
              color={isPenalty ? '#f59e0b' : '#ef4444'}
            />
          </View>
          <View style={[styles.reasonTextCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text
              style={[
                styles.reasonText,
                { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
              ]}
              numberOfLines={1}
            >
              {translateViolationReason(item.reason, lang, isPenalty)}
            </Text>
            {item.violation_number ? (
              <Text
                style={[
                  styles.violationNumberSub,
                  { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
                ]}
                numberOfLines={1}
              >
                #{item.violation_number}
              </Text>
            ) : null}
          </View>
        </View>

        {item.vehicle_plate ? (
          <View
            style={[
              styles.platePill,
              {
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                flexDirection: rowDir,
              },
            ]}
          >
            <MaterialCommunityIcons name="motorbike" size={13} color={colors.textSecondary} />
            <Text style={[styles.plateText, { color: colors.textPrimary }]}>
              {formatBikePlateForDisplay(item.vehicle_plate, lang)}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 2. Clean 3-Column Financial Surface */}
      <View
        style={[
          styles.amountBox,
          {
            backgroundColor: isDarkMode ? 'rgba(255,255,255,0.04)' : '#F8FAFC',
            borderColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
          },
        ]}
      >
        <View style={[styles.amountRow, { flexDirection: rowDir }]}>
          <View style={styles.amountCol}>
            <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>
              {t.violationAmountLabel || 'المبلغ'}
            </Text>
            <Text style={[styles.amountVal, { color: colors.textPrimary }]}>
              {amount.toLocaleString('en-US')} {t.sar || 'ر.س'}
            </Text>
          </View>

          <View style={[styles.amountDivider, { backgroundColor: colors.border }]} />

          <View style={styles.amountCol}>
            <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>
              {t.violationDeductedLabel || 'المخصوم'}
            </Text>
            <Text style={[styles.amountVal, { color: '#10B981' }]}>
              {paid.toLocaleString('en-US')} {t.sar || 'ر.س'}
            </Text>
          </View>

          <View style={[styles.amountDivider, { backgroundColor: colors.border }]} />

          <View style={styles.amountCol}>
            <Text style={[styles.amountLabel, { color: colors.textSecondary }]}>
              {t.violationRemainingLabel || 'المتبقي'}
            </Text>
            <Text
              style={[
                styles.amountVal,
                { color: remaining > 0 ? '#F59E0B' : '#10B981' },
              ]}
            >
              {remaining.toLocaleString('en-US')} {t.sar || 'ر.س'}
            </Text>
          </View>
        </View>

        {amount > 0 && remaining > 0 && paid > 0 ? (
          <View style={styles.progressWrap}>
            <View
              style={[
                styles.progressBar,
                { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#E2E8F0' },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progressPct}%`,
                    backgroundColor: '#10B981',
                    alignSelf: isRTL ? 'flex-end' : 'flex-start',
                  },
                ]}
              />
            </View>
          </View>
        ) : null}
      </View>

      {/* 3. Bottom Footer: Date • Time on Right + Status Badge on Left (in RTL) */}
      <View style={[styles.cardFooterRow, { flexDirection: rowDir }]}>
        <View style={[styles.dateTimeFooterGroup, { flexDirection: rowDir }]}>
          {dateText ? (
            <Text style={[styles.metaDate, { color: colors.textSecondary }]}>
              {dateText}
            </Text>
          ) : null}
          {dateText && timeText ? (
            <Text style={[styles.metaDot, { color: colors.textSecondary }]}>•</Text>
          ) : null}
          {timeText ? (
            <Text style={[styles.metaDate, { color: colors.textSecondary }]}>
              {timeText}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: badge.bg,
              borderColor: badge.border,
              flexDirection: rowDir,
            },
          ]}
        >
          <Ionicons name={badge.icon} size={12} color={badge.text} />
          <Text style={[styles.statusBadgeText, { color: badge.text }]}>{badge.label}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};
