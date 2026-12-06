import React from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CustodyExpenseItem } from '../../../../../shared/services/custodyApi';
import { formatArabicNumber, toArabicDigits } from '../../../../../utils/formatters';
import { amountToArabicWords } from '../../../../../utils/arabicNumberToWords';
import { useBrandLogo } from '../../../../../hooks/app/useBrandLogo';

const RIYAL_SYMBOL = require('../../../../../../assets/images/symbols/saudi_riyal.webp');
const SIGNATURE_IMG = require('../../../../../../assets/images/brand/supervisor_signature.png');

const getFirstAndLastName = (fullName: string): string => {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[parts.length - 1]}`;
};

const isIbrahimMahmoudName = (rawName: string): boolean => {
  const norm = String(rawName || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/\s+/g, ' ');
  return (
    (norm.includes('ابراهيم') && norm.includes('محمود')) ||
    (norm.includes('ibrahim') && norm.includes('mahmoud'))
  );
};

const extractMonthAndDay = (dateStr: string): { month: string; day: string } => {
  const parts = String(dateStr || '').trim().split('-');
  if (parts.length === 3) {
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    return {
      month: isNaN(m) ? parts[1] : String(m),
      day: isNaN(d) ? parts[2] : String(d),
    };
  }
  return { month: '', day: '' };
};

export const REPORT_CATEGORIES = [
  { key: 'fuel', label: 'بنزين', icon: 'flame-outline', color: '#212121', bg: '#fef3c7' },
  { key: 'internet_advance', label: 'سلفة نت', icon: 'wifi-outline', color: '#212121', bg: '#e0f2fe' },
  { key: 'advance', label: 'سلفة شخصية', icon: 'cash-outline', color: '#212121', bg: '#ede9fe' },
  { key: 'license', label: 'رخصة القيادة', icon: 'card-outline', color: '#212121', bg: '#dbeafe' },
  { key: 'spare_parts', label: 'قطع غيار', icon: 'construct-outline', color: '#212121', bg: '#dcfce7' },
  { key: 'other', label: 'مصاريف أخرى', icon: 'receipt-outline', color: '#212121', bg: '#f1f5f9' },
];

export interface ReportPreviewCategoryGroup {
  key: string;
  label: string;
  icon: string;
  color: string;
  bg: string;
  expenses: CustodyExpenseItem[];
  total: number;
}

interface ReportPreviewSummarySectionProps {
  supervisorName: string;
  cleanDateStr: string;
  effectiveOpening: number;
  addedAmount: number;
  totalExpenses: number;
  closingBalance: number;
  groupedCategories: ReportPreviewCategoryGroup[];
  totalInvoiceCount?: number;
  colors?: any;
  isDarkMode?: boolean;
}

export const ReportPreviewSummarySection: React.FC<ReportPreviewSummarySectionProps> = React.memo(({
  supervisorName,
  cleanDateStr,
  effectiveOpening,
  addedAmount,
  totalExpenses,
  closingBalance,
  groupedCategories,
  totalInvoiceCount,
}) => {
  const { logoSource } = useBrandLogo();
  const totalCount =
    totalInvoiceCount ?? groupedCategories.reduce((sum, g) => sum + g.expenses.length, 0);

  const statBoxes = [
    { title: 'الافتتاحي', amount: effectiveOpening, color: '#111827', isHighlight: false },
    { title: 'المضافة', amount: addedAmount, color: '#15803d', isHighlight: false },
    { title: 'المصاريف', amount: totalExpenses, color: '#dc2626', isHighlight: false },
    { title: 'الصافي المتبقي', amount: closingBalance, color: '#ffffff', isHighlight: true },
  ];

  const shortSupervisorName = getFirstAndLastName(supervisorName);

  return (
    <View style={s.pageWrap}>
      {/* Clean Minimal Top Accent Line */}
      <View style={s.topLine} />

      {/* Header: Logo + AAMS LOGISTICS (Right) | Centered Title (No Date) */}
      <View style={s.headerRow}>
        <View style={s.brandGroup}>
          <Image
            source={logoSource}
            style={s.logoImg}
            resizeMode="contain"
          />
          <View style={{ alignItems: 'flex-start' }}>
            <Text style={s.brandAams}>AAMS</Text>
            <Text style={s.brandSub}>LOGISTICS</Text>
          </View>
        </View>

        <View style={s.centerTitleWrap}>
          <Text style={s.docTitle} numberOfLines={1}>تقرير العهدة اليومي</Text>
        </View>

        <View style={s.headerSpacer} />
      </View>

      <View style={s.divider} />

      <View style={s.statsRow}>
        {statBoxes.map((item) => (
          <View
            key={item.title}
            style={[s.statBox, item.isHighlight ? s.statBoxDark : s.statBoxLight]}
          >
            <Text
              style={[s.statTitle, item.isHighlight && { color: 'rgba(255,255,255,0.72)' }]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <View style={s.riyalRow}>
              <Image
                source={RIYAL_SYMBOL}
                style={[s.riyalIconSm, { tintColor: item.color }]}
                resizeMode="contain"
              />
              <Text
                style={[s.statAmount, { color: item.color }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {formatArabicNumber(item.amount, 2)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Net Balance in Arabic Words (التفقيط) */}
      <View style={s.wordsBar}>
        <Text style={s.wordsLabel}>صافي العهدة بالحروف:</Text>
        <Text style={s.wordsText}>{amountToArabicWords(closingBalance)} فقط لا غير</Text>
      </View>

      {/* Section 2: Clean Minimalist Breakdown Table */}
      <Text style={[s.sectionTitle, { marginTop: 16 }]}>تفصيل المصاريف</Text>

      <View style={s.tableWrap}>
        <View style={s.tableHeader}>
          <Text style={[s.thText, { flex: 2.2, textAlign: 'right' }]}>القسم</Text>
          <Text style={[s.thText, { flex: 1, textAlign: 'center' }]}>العدد</Text>
          <Text style={[s.thText, { flex: 1.5, textAlign: 'left' }]}>المبلغ</Text>
        </View>

        {REPORT_CATEGORIES.map((cat) => {
          const grp = groupedCategories.find((g) => g.key === cat.key);
          const count = grp ? grp.expenses.length : 0;
          const total = grp ? grp.total : 0;
          return (
            <View key={cat.key} style={s.tableRow}>
              <Text style={[s.tdLabel, { flex: 2.2 }]}>{cat.label}</Text>
              <Text style={[s.tdCount, { flex: 1, color: count > 0 ? '#111827' : '#9ca3af' }]}>
                {count > 0 ? toArabicDigits(count) : '—'}
              </Text>
              <View style={[s.tdAmountWrap, { flex: 1.5 }]}>
                {total > 0 ? (
                  <View style={s.riyalRow}>
                    <Image source={RIYAL_SYMBOL} style={[s.riyalIconXs, { tintColor: '#111827' }]} resizeMode="contain" />
                    <Text style={s.tdAmount}>{formatArabicNumber(total, 2)}</Text>
                  </View>
                ) : (
                  <Text style={[s.tdAmount, { color: '#9ca3af' }]}>—</Text>
                )}
              </View>
            </View>
          );
        })}

        <View style={s.tableTotalRow}>
          <Text style={[s.totalLabel, { flex: 2.2 }]}>الإجمالي</Text>
          <Text style={[s.totalCount, { flex: 1 }]}>{toArabicDigits(totalCount)}</Text>
          <View style={[s.tdAmountWrap, { flex: 1.5 }]}>
            <View style={s.riyalRow}>
              <Image source={RIYAL_SYMBOL} style={[s.riyalIconXs, { tintColor: '#dc2626' }]} resizeMode="contain" />
              <Text style={s.totalAmount}>{formatArabicNumber(totalExpenses, 2)}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});

export const ReportPreviewFooterCard: React.FC<{
  supervisorName: string;
  selectedDate: string;
}> = React.memo(({ supervisorName, selectedDate }) => {
  const shortName = getFirstAndLastName(supervisorName);
  const showSignature = isIbrahimMahmoudName(supervisorName);
  const { month, day } = extractMonthAndDay(selectedDate);

  return (
    <View style={s.footerWrap}>
      <View style={s.footerBlock}>
        <View style={s.footerSupRow}>
          <Ionicons name="person-outline" size={15} color="#212121" />
          <Text style={s.supervisorTitle} numberOfLines={1}>{shortName}</Text>
        </View>

        {showSignature ? (
          <View style={s.sigBox}>
            {month ? <Text style={s.sigMonth}>{toArabicDigits(month)}</Text> : null}
            <Image source={SIGNATURE_IMG} style={s.sigImg} resizeMode="contain" />
            {day ? <Text style={s.sigDay}>{toArabicDigits(day)}</Text> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
});

const s = StyleSheet.create({
  pageWrap: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 6,
  },
  topLine: {
    height: 3,
    width: '100%',
    backgroundColor: '#111827',
    marginBottom: 12,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  brandGroup: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  logoImg: { width: 28, height: 28 },
  brandAams: { fontSize: 13.5, fontWeight: '900', color: '#111827', letterSpacing: 0.4 },
  brandSub: { fontSize: 6, fontWeight: '800', color: '#6b7280', letterSpacing: 0.9 },
  centerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTitle: { fontSize: 13, fontWeight: '900', color: '#111827', textAlign: 'center' },
  headerSpacer: { width: 76 },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 12 },
  footerWrap: {
    marginTop: 18,
    paddingHorizontal: 14,
    paddingBottom: 6,
    alignItems: 'flex-end',
  },
  footerBlock: {
    alignItems: 'center',
  },
  footerSupRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    zIndex: 3,
  },
  sigBox: {
    width: 68,
    height: 70,
    marginTop: -18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sigImg: {
    width: 44,
    height: 68,
  },
  sigMonth: {
    position: 'absolute',
    top: 20,
    left: 20,
    fontSize: 11.5,
    fontWeight: '400',
    fontStyle: 'italic',
    fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia',
    color: 'rgba(33, 33, 33, 0.74)',
    letterSpacing: 1,
    transform: [{ rotate: '-22deg' }],
    zIndex: 2,
  },
  sigDay: {
    position: 'absolute',
    bottom: 18,
    right: 11,
    fontSize: 11.5,
    fontWeight: '400',
    fontStyle: 'italic',
    fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia',
    color: 'rgba(33, 33, 33, 0.74)',
    letterSpacing: 1,
    transform: [{ rotate: '-22deg' }],
    zIndex: 2,
  },
  supervisorTitle: { fontSize: 13, fontWeight: '800', color: '#111827', textAlign: 'right' },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: '#111827', textAlign: 'right', marginBottom: 8 },
  statsRow: { flexDirection: 'row-reverse', gap: 5 },
  statBox: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBoxLight: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb' },
  statBoxDark: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#111827' },
  statTitle: { fontSize: 8.5, fontWeight: '700', color: '#6b7280', textAlign: 'center', marginBottom: 4 },
  riyalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  riyalIconSm: { width: 11, height: 11 },
  riyalIconXs: { width: 10, height: 10 },
  statAmount: { fontSize: 11.5, fontWeight: '900', textAlign: 'center' },
  wordsBar: {
    marginTop: 8,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 7,
    paddingVertical: 7,
    paddingHorizontal: 10,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  wordsLabel: { fontSize: 9.5, fontWeight: '700', color: '#6b7280', flexShrink: 0 },
  wordsText: { flex: 1, fontSize: 10.5, fontWeight: '800', color: '#111827', textAlign: 'center' },
  tableWrap: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' },
  tableHeader: {
    flexDirection: 'row-reverse',
    backgroundColor: '#f3f4f6',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  thText: { color: '#374151', fontSize: 10, fontWeight: '800' },
  tableRow: {
    flexDirection: 'row-reverse',
    backgroundColor: '#ffffff',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    alignItems: 'center',
  },
  tdLabel: { fontSize: 10.5, fontWeight: '700', color: '#111827', textAlign: 'right' },
  tdCount: { fontSize: 10.5, fontWeight: '700', textAlign: 'center' },
  tdAmountWrap: { alignItems: 'flex-start', justifyContent: 'center' },
  tdAmount: { fontSize: 10.5, fontWeight: '800', color: '#111827' },
  tableTotalRow: {
    flexDirection: 'row-reverse',
    backgroundColor: '#f9fafb',
    borderTopWidth: 1.2,
    borderTopColor: '#111827',
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  totalLabel: { fontSize: 11, fontWeight: '900', color: '#111827', textAlign: 'right' },
  totalCount: { fontSize: 10.5, fontWeight: '800', color: '#111827', textAlign: 'center' },
  totalAmount: { fontSize: 11, fontWeight: '900', color: '#dc2626' },
});
