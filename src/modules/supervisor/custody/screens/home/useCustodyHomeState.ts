import { BranchItem } from '../../../../../services/api';
import { clearCustodyCaches } from '@shared/services/custodyCache';
import { useCustodyData } from './useCustodyData';
import { useCustodyFilters } from './useCustodyFilters';
import { useCustodyModals } from './useCustodyModals';

export { clearCustodyCaches };

interface UseAhdaCustodyStateParams {
  currentUser: any;
  onUpdateUser?: (updated: any) => void;
  initialAction?: string;
  branchAndDate: {
    selectedDate: string;
    dateInitialized: boolean;
    searchReturnDateRef: React.MutableRefObject<string | null>;
    updateSelectedDate: (d: string) => void;
    showDatePickerModal: boolean;
    setShowDatePickerModal: (v: boolean) => void;
    branches: BranchItem[];
    activeBranch: { id: string | null; name: string | null };
    setActiveBranchState: (b: { id: string | null; name: string | null }) => void;
    canSwitchBranch: boolean;
    showBranchModal: boolean;
    setShowBranchModal: (v: boolean) => void;
    mustSelectBranch: boolean;
    setMustSelectBranch: (v: boolean) => void;
  };
}

export function useAhdaCustodyState({
  currentUser,
  onUpdateUser,
  initialAction,
  branchAndDate,
}: UseAhdaCustodyStateParams) {
  const data = useCustodyData({
    selectedDate: branchAndDate.selectedDate,
    dateInitialized: branchAndDate.dateInitialized,
    branches: branchAndDate.branches,
    activeBranch: branchAndDate.activeBranch,
    setActiveBranchState: branchAndDate.setActiveBranchState,
    setShowBranchModal: branchAndDate.setShowBranchModal,
    setMustSelectBranch: branchAndDate.setMustSelectBranch,
    onUpdateUser,
  });

  const filters = useCustodyFilters({
    currentUser,
    days: data.days,
    dayLogs: data.dayLogs,
    selectedDate: branchAndDate.selectedDate,
    dateInitialized: branchAndDate.dateInitialized,
    searchReturnDateRef: branchAndDate.searchReturnDateRef,
    updateSelectedDate: branchAndDate.updateSelectedDate,
    branches: branchAndDate.branches,
    activeBranch: branchAndDate.activeBranch,
    canSwitchBranch: branchAndDate.canSwitchBranch,
  });

  const modals = useCustodyModals({
    days: data.days,
    canAddCustody: filters.canAddCustody,
    canAddExpense: filters.canAddExpense,
    initialAction,
    showDatePickerModal: branchAndDate.showDatePickerModal,
    setShowDatePickerModal: branchAndDate.setShowDatePickerModal,
    showBranchModal: branchAndDate.showBranchModal,
    setShowBranchModal: branchAndDate.setShowBranchModal,
    mustSelectBranch: branchAndDate.mustSelectBranch,
    syncUserProfileBackground: data.syncUserProfileBackground,
    onCloseDayExpenses: filters.handleCloseDayExpenses,
    showDayExpensesPage: filters.showDayExpensesPage,
  });

  return {
    ...data,
    ...filters,
    ...modals,
  };
}
