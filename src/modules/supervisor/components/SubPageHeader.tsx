import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, DeviceEventEmitter } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TabType, ThemeColors } from '../../../types/delegate';

interface SubPageHeaderProps {
  currentTab: TabType;
  colors: ThemeColors;
  isRTL: boolean;
  onBack: () => void;
  activeSession: any;
  selectedHistoryMonthLabel?: string;
  lang: string;
  t: any;
  onOpenOrdersDatePicker?: () => void;
  onOpenOrdersSearchPicker?: () => void;
  onNotifMarkAll?: () => void;
  onNotifClearModal?: () => void;
}

export const SubPageHeader: React.FC<SubPageHeaderProps> = React.memo(({
  currentTab,
  colors,
  isRTL,
  onBack,
  activeSession,
  selectedHistoryMonthLabel,
  lang,
  t,
  onOpenOrdersDatePicker,
  onOpenOrdersSearchPicker,
  onNotifMarkAll,
  onNotifClearModal,
}) => {
  const [isEditingEmployee, setIsEditingEmployee] = useState(false);
  const [identifiersSubTitle, setIdentifiersSubTitle] = useState<string | null>(null);

  useEffect(() => {
    if (currentTab !== 'employees') {
      setIsEditingEmployee(false);
    }
    if (currentTab !== 'identifiers') {
      setIdentifiersSubTitle(null);
    }
  }, [currentTab]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_EDIT_EMPLOYEE_HEADER', (active: boolean) => {
      setIsEditingEmployee(Boolean(active));
    });
    const subIdent = DeviceEventEmitter.addListener(
      'AAMS_IDENTIFIERS_SUBPAGE',
      (title: string | null) => {
        setIdentifiersSubTitle(title || null);
      }
    );
    return () => {
      sub.remove();
      subIdent.remove();
    };
  }, []);

  const getTitle = () => {
    if (currentTab === 'employees' && isEditingEmployee) {
      return 'تعديل بيانات الموظف';
    }
    if (currentTab === 'identifiers' && identifiersSubTitle) {
      return identifiersSubTitle;
    }
    switch (currentTab) {
      case 'notifications':
        return 'مركز الإشعارات';
      case 'dashboard':
      case 'home':
        return 'لوحة مؤشرات الفرع';
      case 'field':
        return 'متابعة الميدان والورديات';
      case 'approvals':
        return 'مركز الموافقات';
      case 'operations':
        return 'المخزن والعمليات';
      case 'oil-change':
        return 'الدبابات المستحقة لتغيير الزيت';
      case 'fleet-oil':
        return 'متابعة زيوت الدبابات';
      case 'add-vehicle':
        return 'إضافة مركبة جديدة';
      case 'accident-report':
        return 'بلاغ عن حادث';
      case 'supervisor-report':
        return 'تقرير مشرف';
      case 'advance-request':
        return 'سلفة';
      case 'employees':
        return 'إدارة وتعديل الموظفين';
      case 'identifiers':
        return 'المعرفات';
      case 'orders-review':
        return 'مراجعة الطلبات';
      case 'absences':
        return 'الغيابات';
      case 'advances-disbursement':
        return 'صرف السلف';
      case 'qr-transfer':
        return 'تجهيز ونقل بيانات المندوب';
      case 'quick-shift':
        return 'إدارة الشفت';
      case 'shift':
        return activeSession ? t.endShiftTitle : t.startShiftTitle;
      case 'history':
        if (selectedHistoryMonthLabel) {
          if (lang === 'ar') return `طلبات شهر ${selectedHistoryMonthLabel}`;
          if (lang === 'ur') return `${selectedHistoryMonthLabel} کے آرڈرز`;
          if (lang === 'bn') return `${selectedHistoryMonthLabel} এর অর্ডারসমূহ`;
          return `${selectedHistoryMonthLabel} Orders`;
        }
        return t.historyTitle;
      case 'violations':
        return t.violationsTitle || 'سجل المخالفات والجزاءات';
      default:
        return t.profileTitle;
    }
  };

  const isDark = colors.bg === '#000000' || colors.bg === '#09090b' || colors.bg === '#0b1120';
  const fgColor = isDark ? '#f5f5f5' : '#212121';

  return (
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
          style={styles.headerBackBtn}
          onPress={() => {
            if (currentTab === 'employees' && isEditingEmployee) {
              DeviceEventEmitter.emit('AAMS_CLOSE_EDIT_EMPLOYEE');
            } else if (currentTab === 'identifiers' && identifiersSubTitle) {
              DeviceEventEmitter.emit('AAMS_CLOSE_IDENTIFIERS_SUBPAGE');
            } else {
              onBack();
            }
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.65}
        >
          <Ionicons
            name={isRTL ? 'arrow-forward' : 'arrow-back'}
            size={24}
            color={fgColor}
          />
        </TouchableOpacity>

        <View style={[styles.subPageTitleContainer, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
          <Text style={[styles.subPageHeaderTitle, { color: fgColor, textAlign: isRTL ? 'right' : 'left' }]}>
            {getTitle()}
          </Text>
        </View>
      </View>

      {currentTab === 'employees' && isEditingEmployee && (
        <TouchableOpacity
          style={styles.headerCalendarBtn}
          onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_EDIT_EMPLOYEE_PASSWORD')}
          hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
          activeOpacity={0.7}
        >
          <Ionicons name="key-outline" size={22} color={fgColor} />
        </TouchableOpacity>
      )}

      {((currentTab === 'employees' && !isEditingEmployee) ||
        currentTab === 'identifiers' ||
        currentTab === 'fleet-oil' ||
        currentTab === 'field' ||
        currentTab === 'absences') && (
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            style={styles.headerCalendarBtn}
            onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_SUPERVISOR_SEARCH', currentTab)}
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <Ionicons name="search-outline" size={22} color={fgColor} />
          </TouchableOpacity>
          {currentTab === 'field' && (
            <TouchableOpacity
              style={styles.headerCalendarBtn}
              onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_FIELD_FILTER')}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
              activeOpacity={0.7}
            >
              <Ionicons name="options-outline" size={22} color={fgColor} />
            </TouchableOpacity>
          )}
          {currentTab === 'absences' && (
            <TouchableOpacity
              style={styles.headerCalendarBtn}
              onPress={() => DeviceEventEmitter.emit('AAMS_OPEN_ABSENCES_CALENDAR')}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
              activeOpacity={0.7}
            >
              <Ionicons name="calendar-outline" size={22} color={fgColor} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {currentTab === 'orders-review' && (
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
          {onOpenOrdersSearchPicker && (
            <TouchableOpacity
              style={styles.headerCalendarBtn}
              onPress={onOpenOrdersSearchPicker}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              activeOpacity={0.7}
            >
              <Ionicons name="search-outline" size={22} color={fgColor} />
            </TouchableOpacity>
          )}
          {onOpenOrdersDatePicker && (
            <TouchableOpacity
              style={styles.headerCalendarBtn}
              onPress={onOpenOrdersDatePicker}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
              activeOpacity={0.7}
            >
              <Ionicons name="calendar-outline" size={22} color={fgColor} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {currentTab === 'notifications' && (
        <TouchableOpacity
          style={styles.headerCalendarBtn}
          onPress={onNotifMarkAll}
          onLongPress={onNotifClearModal}
          delayLongPress={450}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
        >
          <Ionicons name="checkmark-done-circle-outline" size={23} color={fgColor} />
        </TouchableOpacity>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  appHeader: {
    minHeight: 72,
    borderBottomWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subPageHeaderRow: {
    flex: 1,
    alignItems: 'center',
    gap: 12,
  },
  headerBackBtn: {
    width: 36,
    height: 36,
    backgroundColor: 'transparent',
    borderWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCalendarBtn: {
    width: 38,
    height: 38,
    backgroundColor: 'transparent',
    borderWidth: 0,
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
  titleUnderlineBar: {
    width: 34,
    height: 3,
    borderRadius: 2,
    marginTop: 3,
  },
});
