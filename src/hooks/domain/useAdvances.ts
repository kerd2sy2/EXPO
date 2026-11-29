import { useState, useCallback, useEffect } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { apiRequest } from '../../services/api';
import { EmployeeAdvanceItem, MONTHLY_ADVANCE_LIMIT } from '../../modules/mandob/screens/advances/advanceTypes';

export function useAdvances(employeeId?: string | null) {
  const [advances, setAdvances] = useState<EmployeeAdvanceItem[]>([]);
  const [monthlyLimit, setMonthlyLimit] = useState(MONTHLY_ADVANCE_LIMIT);
  const [usedThisMonth, setUsedThisMonth] = useState(0);
  const [remainingThisMonth, setRemainingThisMonth] = useState(MONTHLY_ADVANCE_LIMIT);
  const [approvedThisMonth, setApprovedThisMonth] = useState(0);
  const [internetUsedThisMonth, setInternetUsedThisMonth] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchAdvances = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const res: any = await apiRequest('/advances/me', {
        method: 'GET',
        timeoutMs: 10000,
      });
      if (res && typeof res === 'object') {
        setAdvances(Array.isArray(res.data) ? res.data : []);
        setMonthlyLimit(Number(res.monthly_limit) || MONTHLY_ADVANCE_LIMIT);
        setUsedThisMonth(Number(res.used_this_month) || 0);
        setRemainingThisMonth(
          typeof res.remaining_this_month === 'number'
            ? Math.max(0, res.remaining_this_month)
            : MONTHLY_ADVANCE_LIMIT
        );
        setApprovedThisMonth(Number(res.approved_this_month) || 0);
        setInternetUsedThisMonth(Boolean(res.internet_used_this_month));
      }
    } catch {
      // Non-blocking fetch
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    if (employeeId) {
      fetchAdvances();
    }
  }, [employeeId, fetchAdvances]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_REFRESH_ADVANCES', () => {
      fetchAdvances();
    });
    return () => sub.remove();
  }, [fetchAdvances]);

  return {
    advances,
    monthlyLimit,
    usedThisMonth,
    remainingThisMonth,
    approvedThisMonth,
    internetUsedThisMonth,
    advancesLoading: loading,
    fetchAdvances,
  };
}
