import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  DeviceEventEmitter,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { WorkSession, TabType, Language, ThemeColors } from '../../../types/delegate';

interface DelegateSubPageHeaderProps {
  currentTab: TabType;
  activeSession: WorkSession | null;
  hasConfirmedMotorcycle?: boolean;
  selectedHistoryMonthKey: string | null;
  selectedHistoryMonthLabel: string | null;
  setSelectedHistoryMonthKey: (key: string | null) => void;
  setSelectedHistoryMonthLabel: (label: string | null) => void;
  setCurrentTab: (tab: TabType) => void;
  onPressQr?: () => void;
  onPressVehicleLicense?: () => void;
  topInset: number;
  isRTL: boolean;
  lang: Language;
  colors: ThemeColors;
  t: any;
}

export const DelegateSubPageHeader: React.FC<DelegateSubPageHeaderProps> = React.memo(({
  currentTab,
  activeSession,
  hasConfirmedMotorcycle = false,
  selectedHistoryMonthKey,
  selectedHistoryMonthLabel,
  setSelectedHistoryMonthKey,
  setSelectedHistoryMonthLabel,
  setCurrentTab,
  onPressQr,
  onPressVehicleLicense,
  topInset,
  isRTL,
  lang,
  colors,
  t,
}) => {
  const [canDisputeViolation, setCanDisputeViolation] = useState(false);
  const [showColorLegend, setShowColorLegend] = useState(false);

  useEffect(() => {
    if (currentTab !== 'violation-detail' && currentTab !== 'penalty-detail') {
      setCanDisputeViolation(false);
    }
  }, [currentTab]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_VIOLATION_CAN_DISPUTE', (allowed: boolean) => {
      setCanDisputeViolation(Boolean(allowed));
    });
    return () => sub.remove();
  }, []);

  const titleText =
    currentTab === 'shift'
      ? activeSession
        ? t.endShiftTitle
        : t.startShiftTitle
      : currentTab === 'swap-vehicle'
      ? lang === 'en'
        ? 'Swap Bike'
        : lang === 'ur'
        ? 'بائیک تبدیل کریں'
        : lang === 'bn'
        ? 'বাইক পরিবর্তন করুন'
        : 'تغيير الدباب أثناء الوردية'
      : currentTab === 'select-bike'
      ? lang === 'en'
        ? 'Choose Another Bike'
        : lang === 'ur'
        ? 'دوسری بائیک منتخب کریں'
        : lang === 'bn'
        ? 'অন্য বাইক নির্বাচন করুন'
        : 'اختيار دباب آخر'
      : currentTab === 'select-bike-search'
      ? lang === 'en'
        ? 'Search Plate'
        : lang === 'ur'
        ? 'پلیٹ تلاش کریں'
        : lang === 'bn'
        ? 'প্লেট খুঁজুন'
        : 'بحث بالرقم'
      : currentTab === 'select-bike-manual'
      ? lang === 'en'
        ? 'Manual Entry'
        : lang === 'ur'
        ? 'دستی اندراج'
        : lang === 'bn'
        ? 'ম্যানুয়াল এন্ট্রি'
        : 'إدخال يدوي'
      : currentTab === 'history'
      ? selectedHistoryMonthLabel
        ? lang === 'ar'
          ? `طلبات شهر ${selectedHistoryMonthLabel}`
          : lang === 'ur'
          ? `${selectedHistoryMonthLabel} کے آرڈرز`
          : lang === 'bn'
          ? `${selectedHistoryMonthLabel} এর অর্ডারসমূহ`
          : `${selectedHistoryMonthLabel} Orders`
        : t.historyTitle
      : currentTab === 'violations'
      ? t.violationsTitle || 'سجل المخالفات والجزاءات'
      : currentTab === 'penalty-detail'
      ? lang === 'en'
        ? 'Deduction Details'
        : lang === 'ur'
        ? 'کٹوتی کی تفصیلات'
        : lang === 'bn'
        ? 'কর্তনের বিবরণ'
        : 'تفاصيل الخصم'
      : currentTab === 'violation-detail'
      ? lang === 'en'
        ? 'Violation Details'
        : lang === 'ur'
        ? 'خلاف ورزی کی تفصیلات'
        : lang === 'bn'
        ? 'লঙ্ঘনের বিবরণ'
        : 'تفاصيل المخالفة'
      : currentTab === 'complaints'
      ? lang === 'en'
        ? 'Complaints'
        : lang === 'ur'
        ? 'شکایات'
        : lang === 'bn'
        ? 'অভিযোগ'
        : 'الشكاوى'
      : currentTab === 'advances'
      ? lang === 'en'
        ? 'Financial Advances'
        : lang === 'ur'
        ? 'مالی پیشگی'
        : lang === 'bn'
        ? 'আর্থিক অগ্রিম'
        : 'السلف المالية'
      : currentTab === 'oil-change'
      ? t.oilChangeScreenTitle || (lang === 'ar' ? 'صفحة تغيير الزيت' : 'Oil Change Page')
      : t.profileTitle;

  const isDark = colors.bg === '#000000' || colors.bg === '#09090b' || colors.bg === '#0b1120';
  const fgColor = isDark ? '#f5f5f5' : '#212121';

  return (
    <>
      <View
        style={[
          styles.appHeader,
          {
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
        ]}
      >
        <View style={[styles.subPageHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <TouchableOpacity
            activeOpacity={0.65}
            style={styles.headerBackBtn}
            onPress={() => {
              Keyboard.dismiss();
              if (currentTab === 'swap-vehicle') {
                setCurrentTab('shift');
              } else if (currentTab === 'select-bike-search' || currentTab === 'select-bike-manual') {
                setCurrentTab('select-bike');
              } else if (currentTab === 'select-bike') {
                setCurrentTab(hasConfirmedMotorcycle ? 'shift' : 'home');
              } else if (currentTab === 'violation-detail' || currentTab === 'penalty-detail') {
                setCurrentTab('violations');
              } else if (currentTab === 'history' && selectedHistoryMonthKey) {
                setSelectedHistoryMonthKey(null);
                setSelectedHistoryMonthLabel(null);
              } else {
                setCurrentTab('home');
              }
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name={isRTL ? 'arrow-forward' : 'arrow-back'}
              size={24}
              color={fgColor}
            />
          </TouchableOpacity>

          <View style={[styles.subPageTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.subPageHeaderTitle, { color: fgColor, textAlign: isRTL ? 'right' : 'left' }]}>
              {titleText}
            </Text>
          </View>

          {currentTab === 'shift' && onPressVehicleLicense ? (
            <TouchableOpacity
              activeOpacity={0.65}
              style={styles.headerInfoBtn}
              onPress={onPressVehicleLicense}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <MaterialCommunityIcons name="card-account-details-outline" size={23} color={fgColor} />
            </TouchableOpacity>
          ) : currentTab === 'history' && Boolean(selectedHistoryMonthKey) ? (
            <TouchableOpacity
              activeOpacity={0.65}
              style={styles.headerInfoBtn}
              onPress={() => setShowColorLegend(true)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="help-circle-outline" size={24} color={fgColor} />
            </TouchableOpacity>
          ) : currentTab === 'complaints' ? (
            <TouchableOpacity
              activeOpacity={0.65}
              style={styles.headerInfoBtn}
              onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_NEW_COMPLAINT')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="add-circle-outline" size={25} color={fgColor} />
            </TouchableOpacity>
          ) : currentTab === 'advances' ? (
            <TouchableOpacity
              activeOpacity={0.65}
              style={styles.headerInfoBtn}
              onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_NEW_ADVANCE')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="add-circle-outline" size={25} color={fgColor} />
            </TouchableOpacity>
          ) : (currentTab === 'violation-detail' || currentTab === 'penalty-detail') && canDisputeViolation ? (
            <TouchableOpacity
              activeOpacity={0.65}
              style={styles.headerDisputeBtn}
              onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_VIOLATION_DISPUTE')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="flag-outline" size={22} color="#dc2626" />
            </TouchableOpacity>
          ) : currentTab === 'profile' && onPressQr ? (
            <TouchableOpacity
              activeOpacity={0.65}
              style={styles.headerInfoBtn}
              onPress={onPressQr}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="qr-code-outline" size={23} color={fgColor} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <Modal
        visible={showColorLegend}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowColorLegend(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setShowColorLegend(false)}>
          <Pressable
            style={[
              styles.sheetContainer,
              { backgroundColor: isDark ? '#121212' : '#FFFFFF', borderColor: colors.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <Pressable onPress={() => setShowColorLegend(false)} style={{ paddingVertical: 6 }}>
              <View style={[styles.sheetHandle, { backgroundColor: colors.border, marginBottom: 10 }]} />
            </Pressable>
            <Text style={[styles.sheetTitle, { color: colors.textPrimary, alignSelf: isRTL ? 'flex-end' : 'flex-start' }]}>
              {lang === 'en' ? 'Status Color Guide' : 'دليل ألوان الحالات'}
            </Text>
            <View style={{ width: '100%', gap: 10, marginTop: 6 }}>
              {[
                {
                  color: '#16a34a',
                  title: lang === 'en' ? 'Approved' : 'مصدق',
                  desc: lang === 'en' ? 'Shift reviewed and approved by supervisor' : 'تمت مراجعة الشفت واعتماد الطلبات والمسافة',
                },
                {
                  color: '#f59e0b',
                  title: lang === 'en' ? 'Pending' : 'معالجة',
                  desc: lang === 'en' ? 'Shift waiting for supervisor review' : 'الشفت قيد المراجعة وبانتظار اعتماد المشرف',
                },
                {
                  color: '#ef4444',
                  title: lang === 'en' ? 'Absent' : 'غياب',
                  desc: lang === 'en' ? 'No shift recorded on this workday' : 'غياب بدون تسجيل وردية في هذا اليوم',
                },
                {
                  color: '#2563eb',
                  title: lang === 'en' ? 'Sick Leave' : 'مريض',
                  desc: lang === 'en' ? 'Sick leave recorded for this day' : 'إجازة مرضية مسجلة في هذا اليوم',
                },
                {
                  color: isDark ? '#f5f5f5' : '#212121',
                  title: lang === 'en' ? 'No Shift' : 'بدون شفت',
                  desc: lang === 'en' ? 'No scheduled shift or weekly day off' : 'لا يوجد شفت أو إجازة أسبوعية في هذا اليوم',
                },
              ].map((row) => (
                <View
                  key={row.title}
                  style={[
                    styles.legendModalRow,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <View style={[styles.legendModalDot, { backgroundColor: row.color }]} />
                  <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                    <Text style={[styles.legendModalTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                      {row.title}
                    </Text>
                    <Text style={[styles.legendModalDesc, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                      {row.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  appHeader: {
    height: 72,
    borderBottomWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subPageHeaderRow: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    gap: 12,
  },
  headerBackBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'transparent',
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfoBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'transparent',
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerDisputeBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subPageTitleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  subPageHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  legendModalRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 12,
  },
  legendModalDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendModalTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  legendModalDesc: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    alignItems: 'center',
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    marginBottom: 18,
  },
  sheetIconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetAsteriskText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ef4444',
    lineHeight: 36,
    marginTop: 6,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  sheetMessage: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  sheetOkBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetOkBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});
