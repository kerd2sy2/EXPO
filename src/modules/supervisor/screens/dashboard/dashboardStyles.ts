import { StyleSheet } from 'react-native';

export const dashboardStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
  },
  // ── 1. Unified Summary Card (matches Driver Home Target Card) ──
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 18,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  heroHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTitleGroup: {
    alignItems: 'center',
    gap: 10,
  },
  heroIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  heroSubtitle: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  heroMetricsSurface: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  heroStatItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  heroStatLbl: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  heroStatVal: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 32,
  },
  heroProgressRow: {
    marginTop: 14,
    alignItems: 'center',
    gap: 10,
  },
  progressBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  heroPctText: {
    fontSize: 13,
    fontWeight: '900',
    minWidth: 36,
    textAlign: 'center',
  },

  // ── 2. Separate KPI Cards (matches Driver Home Working Days / Salary Cards) ──
  kpiRow: {
    gap: 14,
    marginBottom: 14,
    alignItems: 'stretch',
  },
  kpiCard: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    height: 74,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  kpiIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiTextCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  kpiNumber: {
    fontSize: 17.5,
    fontWeight: '900',
    marginTop: 1,
    textAlign: 'center',
  },
  riyalValueRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 1,
  },
  riyalSymbolImg: {
    width: 13.5,
    height: 13.5,
  },

  // ── 3. Section Header & Separate Quick Action Cards (matches Driver Home Shift/History Cards) ──
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 14,
  },
  actionCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 14,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTextCol: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  actionBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  actionBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
});
