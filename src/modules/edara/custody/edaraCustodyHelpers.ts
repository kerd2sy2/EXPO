import { CustodyDayData } from '../../supervisor/custody/services/custodyApi';

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export interface CustodyCategorySummary {
  key: string;
  label: string;
  amount: number;
  color: string;
}

export interface CustodyMonthSummary {
  monthKey: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  monthLabel: string; // e.g. "ديسمبر 2026"
  daysInMonth: number; // 28 | 29 | 30 | 31
  rangeLabel: string; // e.g. "من 1 إلى 31 ديسمبر"
  totalSpent: number;
  totalAdded: number;
  closingBalance: number;
  recordedDaysCount: number;
  invoicesCount: number;
  categories: CustodyCategorySummary[];
  days: CustodyDayData[]; // sorted ascending (day 1 -> day 30/31) for timeline
}

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

export function calcDayActiveExpenses(day: CustodyDayData): number {
  if (Array.isArray(day.expenses) && day.expenses.length > 0) {
    return day.expenses
      .filter((e) => !e.is_excluded)
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }
  return Number(day.total_expenses) || 0;
}

export function formatMoney(n: number): string {
  const val = Number(n) || 0;
  return Number.isInteger(val)
    ? val.toLocaleString('en-US')
    : val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function groupCustodyByMonth(days: CustodyDayData[]): CustodyMonthSummary[] {
  const map = new Map<string, CustodyDayData[]>();

  for (const day of days) {
    const rawDate = String(day.date || '').trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawDate);
    if (!match) continue;
    const monthKey = `${match[1]}-${match[2]}`;
    const list = map.get(monthKey);
    if (list) list.push(day);
    else map.set(monthKey, [day]);
  }

  const summaries: CustodyMonthSummary[] = [];

  for (const [monthKey, monthDays] of map.entries()) {
    const [yStr, mStr] = monthKey.split('-');
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const monthName = ARABIC_MONTHS[month - 1] || mStr;
    const daysInMonth = getDaysInMonth(year, month);

    // Sort ascending from day 1 -> day 30/31 for chronological timeline
    const sortedDays = [...monthDays].sort((a, b) => String(a.date).localeCompare(String(b.date)));

    let totalSpent = 0;
    let totalAdded = 0;
    let invoicesCount = 0;
    const catTotals: Record<string, number> = {
      fuel: 0,
      internet_advance: 0,
      advance: 0,
      license: 0,
      spare_parts: 0,
      other: 0,
    };

    for (const d of sortedDays) {
      totalSpent += calcDayActiveExpenses(d);
      totalAdded += Number(d.added_amount) || 0;
      if (Array.isArray(d.expenses) && d.expenses.length > 0) {
        const active = d.expenses.filter((e) => !e.is_excluded);
        invoicesCount += active.length;
        for (const e of active) {
          const k = catTotals[e.category] !== undefined ? e.category : 'other';
          catTotals[k] += Number(e.amount) || 0;
        }
      } else if (d.totals) {
        catTotals.fuel += Number(d.totals.fuel) || 0;
        catTotals.internet_advance += Number(d.totals.internet_advance) || 0;
        catTotals.advance += Number(d.totals.advance) || 0;
        catTotals.license += Number(d.totals.license) || 0;
        catTotals.spare_parts += Number(d.totals.spare_parts) || 0;
        catTotals.other += Number(d.totals.other) || 0;
      }
    }

    const lastDay = sortedDays[sortedDays.length - 1];
    const closingBalance = Number(lastDay?.closing_balance) || 0;

    const categories: CustodyCategorySummary[] = [
      { key: 'fuel', label: 'بنزين', amount: catTotals.fuel, color: '#d97706' },
      { key: 'internet_advance', label: 'سلفة نت', amount: catTotals.internet_advance, color: '#0284c7' },
      { key: 'advance', label: 'سلفة شخصية', amount: catTotals.advance, color: '#7c3aed' },
      { key: 'license', label: 'رخص قيادة', amount: catTotals.license, color: '#2563eb' },
      { key: 'spare_parts', label: 'قطع غيار', amount: catTotals.spare_parts, color: '#16a34a' },
      { key: 'other', label: 'مصاريف أخرى', amount: catTotals.other, color: '#64748b' },
    ].filter((c) => c.amount > 0);

    summaries.push({
      monthKey,
      year,
      month,
      monthLabel: `${monthName} ${year}`,
      daysInMonth,
      rangeLabel: `من 1 إلى ${daysInMonth} ${monthName}`,
      totalSpent,
      totalAdded,
      closingBalance,
      recordedDaysCount: sortedDays.length,
      invoicesCount,
      categories,
      days: sortedDays,
    });
  }

  // Newest month first
  return summaries.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

export function getCategoryLabelAr(cat: string): string {
  switch (cat) {
    case 'fuel':
      return 'بنزين';
    case 'internet_advance':
      return 'سلفة نت';
    case 'advance':
      return 'سلفة شخصية';
    case 'license':
      return 'رخصة قيادة';
    case 'spare_parts':
      return 'قطع غيار';
    default:
      return 'مصاريف أخرى';
  }
}
