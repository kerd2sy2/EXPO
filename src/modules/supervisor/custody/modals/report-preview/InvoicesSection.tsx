import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { CustodyExpenseItem } from '../../../../../shared/services/custodyApi';
import { formatImageUrl } from '../../../../../services/api';
import { formatArabicNumber } from '../../../../../utils/formatters';
import { amountToArabicWords } from '../../../../../utils/arabicNumberToWords';
import { AAMS_BUTTON_GRADIENT } from '../../../../../constants/delegateTheme';
import { ReportPreviewCategoryGroup } from './SummarySection';

const RIYAL_SYMBOL = require('../../../../../../assets/images/symbols/saudi_riyal.webp');

export type ReportPreviewFlatItem =
  | { type: 'empty'; key: string }
  | { type: 'banner'; key: string; label: string; icon: string; bg: string }
  | { type: 'invoice'; key: string; exp: CustodyExpenseItem; isLastInGroup?: boolean };

interface ReportPreviewRowProps {
  item: ReportPreviewFlatItem;
  colors: any;
  isDarkMode: boolean;
  onPreviewImage: (url: string) => void;
}

export const ReportPreviewRow: React.FC<ReportPreviewRowProps> = React.memo(
  ({ item, onPreviewImage }) => {
    if (item.type === 'empty') {
      return (
        <View style={s.emptyPaperBox}>
          <LottieView
            source={require('../../../../../../assets/animations/lottie/empty_invoices.lottie')}
            autoPlay
            loop
            style={{ width: 110, height: 110 }}
          />
          <Text style={s.emptyTitle}>لا توجد فواتير مسجلة لهذا اليوم</Text>
          <Text style={s.emptySub}>يحتوي التقرير على ملخص الأرصدة فقط</Text>
        </View>
      );
    }

    if (item.type === 'banner') {
      return (
        <View style={[s.paperBandWrap, s.sectionCardTop]}>
          <View style={[s.catHeadingBar, AAMS_BUTTON_GRADIENT]}>
            <View style={s.catIconBox}>
              <Ionicons name={item.icon as any} size={15} color="#ffffff" />
            </View>
            <Text style={s.catHeadingTitle}>{item.label}</Text>
          </View>
        </View>
      );
    }

    const { exp, isLastInGroup } = item;
    const fullImgUrl = formatImageUrl(exp.image_url);
    const hasImg = !!fullImgUrl;

    return (
      <View style={[s.paperBandWrap, isLastInGroup && s.sectionCardBottom]}>
        <View style={s.invoiceCard}>
          {/* Post Header: Statement as Card Title */}
          <View style={s.postHeader}>
            <View style={[s.rowIconBox, { backgroundColor: '#f1f5f9' }]}>
              <Ionicons name="document-text-outline" size={13} color="#212121" />
            </View>
            <View style={s.nameWrap}>
              <Text style={s.recipientText}>{exp.recipient_name || '—'}</Text>
              {exp.export_number ? (
                <View style={s.exportPill}>
                  <Text style={s.exportPillText}>وارد {exp.export_number}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Post Media: Invoice Image */}
          {hasImg ? (
            <TouchableOpacity
              style={s.imgFrame}
              activeOpacity={0.9}
              onPress={() => onPreviewImage(fullImgUrl)}
            >
              <ExpoImage
                source={{ uri: fullImgUrl }}
                style={s.img}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={0}
                recyclingKey={fullImgUrl}
              />
              <View style={s.zoomHint}>
                <Ionicons name="scan-outline" size={12} color="#ffffff" />
                <Text style={s.zoomHintText}>تكبير</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={s.noAttachRow}>
              <Text style={s.noAttachText}>بدون صورة مرفقة</Text>
            </View>
          )}

          {/* Post Footer: Right = Amount + Riyal | Left = Amount in Arabic Words */}
          <View style={s.postFooter}>
            <View style={s.footerAmountSide}>
              <View style={[s.rowIconBox, { backgroundColor: '#dcfce7' }]}>
                <Ionicons name="cash-outline" size={13} color="#212121" />
              </View>
              <Text style={s.amountVal}>{formatArabicNumber(exp.amount, 2)}</Text>
              <Image source={RIYAL_SYMBOL} style={s.riyalIcon} resizeMode="contain" />
            </View>
            <Text style={s.amountWords}>{amountToArabicWords(exp.amount)}</Text>
          </View>
        </View>
      </View>
    );
  }
);

export const buildReportPreviewFlatItems = (
  expenses: CustodyExpenseItem[],
  groupedCategories: ReportPreviewCategoryGroup[]
): ReportPreviewFlatItem[] => {
  if (expenses.length === 0) {
    return [{ type: 'empty', key: 'empty-invoices' }];
  }

  const items: ReportPreviewFlatItem[] = [];

  groupedCategories.forEach((group) => {
    items.push({
      type: 'banner',
      key: `banner-${group.key}`,
      label: group.label,
      icon: group.icon,
      bg: group.bg,
    });
    const lastIdx = group.expenses.length - 1;
    group.expenses.forEach((exp, idx) => {
      items.push({
        type: 'invoice',
        key: `inv-${group.key}-${exp.id || idx}`,
        exp,
        isLastInGroup: idx === lastIdx,
      });
    });
  });
  return items;
};

const s = StyleSheet.create({
  emptyPaperBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingVertical: 24,
    paddingHorizontal: 18,
    marginTop: 12,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: { fontSize: 13, fontWeight: '800', color: '#111827', textAlign: 'center' },
  emptySub: { fontSize: 11, fontWeight: '500', color: '#6b7280', textAlign: 'center' },
  paperBandWrap: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#e5e7eb',
  },
  sectionCardTop: {
    marginTop: 14,
    paddingTop: 10,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderTopWidth: 1,
  },
  sectionCardBottom: {
    paddingBottom: 12,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomWidth: 1,
  },
  catHeadingBar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
    marginBottom: 4,
  },
  catIconBox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catHeadingTitle: { fontSize: 13, fontWeight: '900', color: '#ffffff' },
  invoiceCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  postHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7,
  },
  rowIconBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  nameWrap: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  recipientText: { fontSize: 12.5, fontWeight: '800', color: '#111827', textAlign: 'right', flexShrink: 1 },
  exportPill: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  exportPillText: { fontSize: 9.5, fontWeight: '800', color: '#374151' },
  postFooter: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerAmountSide: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  riyalIcon: { width: 13, height: 13, tintColor: '#111827' },
  amountVal: { fontSize: 13.5, fontWeight: '900', color: '#111827' },
  amountWords: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4b5563',
    textAlign: 'left',
    lineHeight: 15,
  },
  imgFrame: {
    height: 180,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  zoomHint: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  zoomHintText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  noAttachRow: {
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  noAttachText: { fontSize: 10, fontWeight: '600', color: '#9ca3af' },
});
