import { useState, useEffect, useCallback } from 'react';
import { BackHandler } from 'react-native';
import * as Linking from 'expo-linking';
import { CustodyDayData, CustodyExpenseItem } from '@shared/services/custodyApi';
import { calculateNextExportNumber } from '../../utils/exportNumber';
import { AhdaAlertConfig } from '../../modals/ActionAlert';

const useShareIntentContext = () => ({ hasShareIntent: false, shareIntent: null as any, resetShareIntent: () => {} });

interface UseCustodyModalsParams {
  days: CustodyDayData[];
  canAddCustody: boolean;
  canAddExpense: boolean;
  initialAction?: string;
  showDatePickerModal: boolean;
  setShowDatePickerModal: (v: boolean) => void;
  showBranchModal: boolean;
  setShowBranchModal: (v: boolean) => void;
  mustSelectBranch: boolean;
  syncUserProfileBackground: () => void;
  onCloseDayExpenses: () => void;
  showDayExpensesPage: boolean;
}

export function useCustodyModals({
  days,
  canAddCustody,
  canAddExpense,
  initialAction,
  showDatePickerModal,
  setShowDatePickerModal,
  showBranchModal,
  setShowBranchModal,
  mustSelectBranch,
  syncUserProfileBackground,
  onCloseDayExpenses,
  showDayExpensesPage,
}: UseCustodyModalsParams) {
  const [showProfile, setShowProfile] = useState<boolean>(false);
  const [showAddCustodyModal, setShowAddCustodyModal] = useState<boolean>(false);
  const [addCustodyAmount, setAddCustodyAmount] = useState<string>('');
  const [addCustodyLoading, setAddCustodyLoading] = useState<boolean>(false);
  const [showLogsSheet, setShowLogsSheet] = useState<boolean>(false);
  const [alertConfig, setAlertConfig] = useState<AhdaAlertConfig | null>(null);
  const [showQuickCategoryModal, setShowQuickCategoryModal] = useState<boolean>(false);

  const [showAddExpenseModal, setShowAddExpenseModal] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('fuel');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseRecipient, setExpenseRecipient] = useState<string>('');
  const [exportNumber, setExportNumber] = useState<string>('');
  const [invoiceImageUri, setInvoiceImageUri] = useState<string | null>(null);
  const [addExpenseLoading, setAddExpenseLoading] = useState<boolean>(false);

  const [editingExpense, setEditingExpense] = useState<CustodyExpenseItem | null>(null);
  const [editCategory, setEditCategory] = useState<string>('fuel');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editRecipient, setEditRecipient] = useState<string>('');
  const [editExportNumber, setEditExportNumber] = useState<string>('');
  const [editImageUri, setEditImageUri] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>('');
  const [editLoading, setEditLoading] = useState<boolean>(false);

  const [showSearchModal, setShowSearchModal] = useState<boolean>(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState<boolean>(false);
  const [showReportPreviewModal, setShowReportPreviewModal] = useState<boolean>(false);
  const [showNoInvoicesNoticeModal, setShowNoInvoicesNoticeModal] = useState<boolean>(false);
  const [sharedImagePending, setSharedImagePending] = useState<string | null>(null);

  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!canAddExpense) return;
    if (initialAction === 'add_expense') setShowQuickCategoryModal(true);
    const handleUrl = (url: string | null) => {
      if (url && (url.includes('add_expense') || url.includes('action=add_expense'))) {
        setShowQuickCategoryModal(true);
      }
    };
    Linking.getInitialURL().then(handleUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => handleUrl(event.url));
    return () => sub.remove();
  }, [initialAction, canAddExpense]);

  useEffect(() => {
    if (showAddExpenseModal) {
      if (selectedCategory === 'internet_advance' || selectedCategory === 'advance') {
        if (!exportNumber.trim()) setExportNumber(calculateNextExportNumber(days));
      } else {
        setExportNumber('');
      }
    }
  }, [showAddExpenseModal, selectedCategory, days]);

  useEffect(() => {
    if (!hasShareIntent || !shareIntent?.files?.length) return;
    const targetUri = shareIntent.files[0]?.path || (shareIntent as any)?.value;
    if (!targetUri) return;
    setShowDatePickerModal(false);
    setShowLogsSheet(false);
    setShowAddCustodyModal(false);
    setShowReportPreviewModal(false);
    setEditingExpense(null);
    setPreviewImage(null);
    setSharedImagePending(targetUri);
    resetShareIntent();
  }, [hasShareIntent, shareIntent, resetShareIntent, setShowDatePickerModal]);

  const handleOpenAddCustodyFast = useCallback(() => {
    syncUserProfileBackground();
    if (!canAddCustody) {
      setAlertConfig({ type: 'warning', title: 'غير مصرح', message: 'ليس لديك صلاحية لإضافة أو تعديل مبلغ العهدة.' });
      return;
    }
    setShowAddCustodyModal(true);
  }, [canAddCustody, syncUserProfileBackground]);

  const handleOpenAddExpenseFast = useCallback(
    (categoryKey?: string | null) => {
      syncUserProfileBackground();
      if (!canAddExpense) {
        setAlertConfig({ type: 'warning', title: 'غير مصرح', message: 'ليس لديك صلاحية لتسجيل المصروفات (الصرف).' });
        return;
      }
      if (categoryKey) setSelectedCategory(categoryKey);
      setShowAddExpenseModal(true);
    },
    [canAddExpense, syncUserProfileBackground]
  );

  useEffect(() => {
    const onBackPress = () => {
      if (sharedImagePending) { setSharedImagePending(null); return true; }
      if (showNoInvoicesNoticeModal) { setShowNoInvoicesNoticeModal(false); return true; }
      if (showReportPreviewModal) { setShowReportPreviewModal(false); return true; }
      if (previewImage) { setPreviewImage(null); return true; }
      if (showDatePickerModal) { setShowDatePickerModal(false); return true; }
      if (showLogsSheet) { setShowLogsSheet(false); return true; }
      if (editingExpense) { setEditingExpense(null); return true; }
      if (showAddExpenseModal) { setShowAddExpenseModal(false); return true; }
      if (showAddCustodyModal) { setShowAddCustodyModal(false); return true; }
      if (showDayExpensesPage) { onCloseDayExpenses(); return true; }
      if (showProfile) { setShowProfile(false); return true; }
      if (showBranchModal && !mustSelectBranch) { setShowBranchModal(false); return true; }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [
    sharedImagePending, showNoInvoicesNoticeModal, showReportPreviewModal, previewImage,
    showDatePickerModal, showLogsSheet, editingExpense, showAddExpenseModal,
    showAddCustodyModal, showDayExpensesPage, onCloseDayExpenses, showProfile,
    showBranchModal, mustSelectBranch, setShowDatePickerModal, setShowBranchModal,
  ]);

  return {
    showProfile, setShowProfile,
    showAddCustodyModal, setShowAddCustodyModal, addCustodyAmount, setAddCustodyAmount,
    addCustodyLoading, setAddCustodyLoading, showLogsSheet, setShowLogsSheet,
    alertConfig, setAlertConfig, showQuickCategoryModal, setShowQuickCategoryModal,
    showAddExpenseModal, setShowAddExpenseModal, selectedCategory, setSelectedCategory,
    expenseAmount, setExpenseAmount, expenseRecipient, setExpenseRecipient,
    exportNumber, setExportNumber, invoiceImageUri, setInvoiceImageUri,
    addExpenseLoading, setAddExpenseLoading, editingExpense, setEditingExpense,
    editCategory, setEditCategory, editAmount, setEditAmount, editRecipient, setEditRecipient,
    editExportNumber, setEditExportNumber, editImageUri, setEditImageUri, editDate, setEditDate,
    editLoading, setEditLoading, showSearchModal, setShowSearchModal,
    previewImage, setPreviewImage, exportingExcel, setExportingExcel,
    showReportPreviewModal, setShowReportPreviewModal,
    showNoInvoicesNoticeModal, setShowNoInvoicesNoticeModal,
    sharedImagePending, setSharedImagePending,
    handleOpenAddCustodyFast, handleOpenAddExpenseFast,
  };
}
