import { Platform, StyleSheet } from 'react-native';

export const violationsStyles = StyleSheet.create({
  tabContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 15,
  },
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 16,
  },
  listContainer: {
    gap: 14,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  reasonWrap: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  reasonIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  reasonText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  violationNumberSub: {
    fontSize: 11.5,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardFooterRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  dateTimeFooterGroup: {
    alignItems: 'center',
    gap: 6,
  },
  metaDot: {
    fontSize: 12,
    fontWeight: '800',
  },
  platePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignItems: 'center',
    gap: 4,
  },
  plateText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  metaDate: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  amountBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 8,
  },
  amountRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  amountDivider: {
    width: 1,
    height: 26,
  },
  amountLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  amountVal: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  progressWrap: {
    marginTop: 2,
  },
  progressBar: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  notesBox: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  notesText: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
  },
  loadingContainer: {
    gap: 14,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 7,
  },
  skeletonBadge: {
    width: 58,
    height: 22,
    borderRadius: 11,
  },
  skeletonBox: {
    height: 54,
    borderRadius: 12,
    marginTop: 4,
  },
  emptyStateWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyLottie: {
    width: 210,
    height: 210,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 20,
  },
});
