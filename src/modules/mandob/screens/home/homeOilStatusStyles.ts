import { StyleSheet } from 'react-native';

export const homeOilStatusStyles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '800',
  },
  cycleCornerText: {
    fontSize: 11,
    fontWeight: '600',
  },
  bodySurface: {
    marginTop: 14,
    minHeight: 88,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  emptyBodySurface: {
    justifyContent: 'center',
    gap: 4,
  },
  emptyTitleText: {
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  skeletonBarSm: {
    width: 48,
    height: 10,
    borderRadius: 5,
  },
  skeletonBarLg: {
    width: 96,
    height: 20,
    borderRadius: 6,
  },
  skeletonBarMd: {
    width: 80,
    height: 11,
    borderRadius: 5,
  },
  statsCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  statCaption: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  remainingBigValue: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 1,
  },
  drivenInlineRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  drivenInlineText: {
    fontSize: 12,
    fontWeight: '600',
  },
  plateHolder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentsRow: {
    marginTop: 14,
    gap: 6,
  },
  segmentCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  segmentTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  segmentFill: {
    height: '100%',
    borderRadius: 4,
  },
  segmentTickText: {
    fontSize: 10,
    fontWeight: '700',
  },
  urgentBanner: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    gap: 6,
  },
  urgentText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#ef4444',
  },
});
