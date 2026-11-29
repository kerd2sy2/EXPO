import { StyleSheet } from 'react-native';

export const ahdaNetCustodyCardStyles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  titleGroup: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'right',
    flexShrink: 1,
  },
  balanceBox: {
    alignItems: 'flex-start',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metricsSurface: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginBottom: 3,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 28,
  },
  progressRow: {
    marginTop: 14,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    flexDirection: 'row-reverse',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressPct: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 34,
    textAlign: 'center',
  },
  footerAction: {
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1,
    width: '100%',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
