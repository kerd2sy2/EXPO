import React from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, StyleSheet } from 'react-native';
import { ThemeColors } from '@shared/theme';
import { PLATFORM_BACKGROUNDS } from '../../modals/edit-employee/helpers';
import { IdentifierCounts } from './identifiersHelpers';

interface IdentifierPlatformPickerViewProps {
  ninjaCounts: IdentifierCounts;
  keetaCounts: IdentifierCounts;
  hungerCounts: IdentifierCounts;
  onSelectPlatform: (platform: 'ninja' | 'keeta' | 'hungerstation') => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const IdentifierPlatformPickerView: React.FC<IdentifierPlatformPickerViewProps> = ({
  ninjaCounts,
  keetaCounts,
  hungerCounts,
  onSelectPlatform,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';

  const platforms = [
    {
      key: 'ninja' as const,
      bannerBg: '#20c5d4',
      alignTop: false,
      stats: ninjaCounts,
    },
    {
      key: 'keeta' as const,
      bannerBg: '#ffe600',
      alignTop: true,
      stats: keetaCounts,
    },
    {
      key: 'hungerstation' as const,
      bannerBg: '#ffdf00',
      alignTop: false,
      stats: hungerCounts,
    },
  ];

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {platforms.map((p) => (
        <TouchableOpacity
          key={p.key}
          activeOpacity={0.86}
          onPress={() => onSelectPlatform(p.key)}
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              shadowOpacity: isDarkMode ? 0.28 : 0.09,
            },
          ]}
        >
          {/* Vibrant Full-Bleed Brand Banner */}
          <View style={[styles.banner, { backgroundColor: p.bannerBg }]}>
            <Image
              source={PLATFORM_BACKGROUNDS[p.key]}
              style={styles.bannerCover}
              resizeMode="cover"
            />
          </View>

          {/* Compact Clean Footer Stats */}
          <View style={[styles.footer, { flexDirection: rowDir }]}>
            {[
              { label: 'شغال الآن', val: p.stats.workingNow, color: '#16a34a' },
              { label: 'متاح', val: p.stats.availableNotWorking, color: '#0284c7' },
              { label: 'فاضي', val: p.stats.unlinked, color: '#d97706' },
              { label: 'موقوف', val: p.stats.suspended, color: '#ef4444' },
            ].map((s, idx) => (
              <React.Fragment key={s.label}>
                {idx > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
                  <Text style={[styles.statLbl, { color: colors.textSecondary }]}>{s.label}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-evenly',
    paddingHorizontal: 14,
    paddingTop: 84,
    paddingBottom: 16,
    gap: 18,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
  },
  banner: {
    height: 132,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  bannerCover: {
    width: '100%',
    height: '100%',
  },
  footer: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  divider: {
    width: 1,
    height: 24,
    opacity: 0.7,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontSize: 15.5,
    fontWeight: '900',
  },
  statLbl: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
