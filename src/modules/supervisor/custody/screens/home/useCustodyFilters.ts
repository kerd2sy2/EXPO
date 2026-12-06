import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  CustodyDayData,
  CustodyExpenseItem,
  CustodyLogItem,
  hasAddCustodyPermission,
  hasAddExpensePermission,
  hasDeleteCustodyPermission,
} from '@shared/services/custodyApi';
import { BranchItem } from '../../../../../services/api';
import { extractUserBranchId } from './helpers';

const syncCustodyWidget = (_data?: any) => {};

interface UseCustodyFiltersParams {
  currentUser: any;
  days: CustodyDayData[];
  dayLogs: CustodyLogItem[];
  selectedDate: string;
  dateInitialized: boolean;
  searchReturnDateRef: React.MutableRefObject<string | null>;
  updateSelectedDate: (d: string) => void;
  branches: BranchItem[];
  activeBranch: { id: string | null; name: string | null };
  canSwitchBranch: boolean;
}

export function useCustodyFilters({
  currentUser,
  days,
  dayLogs,
  selectedDate,
  dateInitialized,
  searchReturnDateRef,
  updateSelectedDate,
  branches,
  activeBranch,
  canSwitchBranch,
}: UseCustodyFiltersParams) {
  const [showDayExpensesPage, setShowDayExpensesPage] = useState<boolean>(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [initialExpenseForDetails, setInitialExpenseForDetails] = useState<CustodyExpenseItem | null>(null);

  const canAddCustody = useMemo(() => hasAddCustodyPermission(currentUser), [currentUser]);
  const canAddExpense = useMemo(() => hasAddExpensePermission(currentUser), [currentUser]);
  const canDeleteCustody = useMemo(() => hasDeleteCustodyPermission(currentUser), [currentUser]);

  const handleCloseDayExpenses = useCallback(() => {
    setShowDayExpensesPage(false);
    setSelectedCategoryFilter(null);
    setInitialExpenseForDetails(null);
    if (searchReturnDateRef.current) {
      const returnDate = searchReturnDateRef.current;
      searchReturnDateRef.current = null;
      updateSelectedDate(returnDate);
    }
  }, [searchReturnDateRef, updateSelectedDate]);

  const currentDay = useMemo(() => {
    const raw = days.find((d) => d.date === selectedDate) || null;
    if (!raw) return null;
    const activeExpenses = (raw.expenses || []).filter((e) => !e.is_excluded);
    const activeTotalExpenses = activeExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const effectiveOpening = raw.opening_balance || 0;
    const addedAmount = raw.added_amount || 0;
    return {
      ...raw,
      total_expenses: activeTotalExpenses,
      closing_balance: effectiveOpening + addedAmount - activeTotalExpenses,
    };
  }, [days, selectedDate]);

  const effectiveOpeningBalance = useMemo(() => {
    if (currentDay?.opening_balance && currentDay.opening_balance > 0) return currentDay.opening_balance;
    const previousDays = days.filter((d) => d.date < selectedDate).sort((a, b) => b.date.localeCompare(a.date));
    if (previousDays.length > 0) {
      const prev = previousDays[0];
      const prevActiveExpenses = (prev.expenses || []).filter((e) => !e.is_excluded);
      const prevTotal = prevActiveExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      return (prev.opening_balance || 0) + (prev.added_amount || 0) - prevTotal;
    }
    return currentDay?.opening_balance ?? 0;
  }, [days, selectedDate, currentDay]);

  const custodyAddedLogs = useMemo(() => dayLogs.filter((l) => l.action_type === 'ADD_CUSTODY'), [dayLogs]);
  const custodyTotalAvailable = effectiveOpeningBalance + (currentDay?.added_amount ?? 0);

  useEffect(() => {
    if (!dateInitialized) return;
    const parts = selectedDate.split('-');
    const dateLabel = parts.length === 3 ? `${parseInt(parts[2], 10)}/${parseInt(parts[1], 10)}` : selectedDate;
    const userBranchId = extractUserBranchId(currentUser);
    const currentBranchObj = { id: activeBranch.id || userBranchId || 'default', name: activeBranch.name || 'الفرع الأول' };
    syncCustodyWidget({
      currentDay,
      effectiveOpeningBalance,
      activeBranch: currentBranchObj,
      allBranches: canSwitchBranch && branches.length > 1 ? branches : [currentBranchObj],
      allDays: days,
      dateLabel,
    });
  }, [currentDay, effectiveOpeningBalance, activeBranch, branches, canSwitchBranch, days, selectedDate, dateInitialized, currentUser]);

  return {
    showDayExpensesPage, setShowDayExpensesPage,
    selectedCategoryFilter, setSelectedCategoryFilter,
    initialExpenseForDetails, setInitialExpenseForDetails,
    canAddCustody, canAddExpense, canDeleteCustody,
    handleCloseDayExpenses,
    currentDay, effectiveOpeningBalance, custodyAddedLogs, custodyTotalAvailable,
  };
}
