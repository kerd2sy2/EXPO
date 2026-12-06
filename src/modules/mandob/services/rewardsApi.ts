import { apiRequest } from '../../../services/api';
import { clearApiGetCache } from '../../../services/api/apiClientCore';

export interface ScratchRewardItem {
  id: string;
  employee_id: string;
  employee_name: string;
  amount: number;
  title: string;
  note?: string;
  status: 'PENDING' | 'SCRATCHED' | 'PAID';
  scratched_at?: string | null;
  created_at: string;
}

export const rewardsApi = {
  async getMyActiveRewards(forceRefresh = false): Promise<ScratchRewardItem[]> {
    try {
      if (forceRefresh) {
        clearApiGetCache();
      }
      const resp = await apiRequest<{ data?: ScratchRewardItem[] }>(
        `/rewards/me?_t=${Date.now()}`,
        { timeoutMs: 8000 }
      );
      return Array.isArray(resp?.data) ? resp.data : [];
    } catch {
      return [];
    }
  },

  async scratchReward(id: string): Promise<ScratchRewardItem | null> {
    const resp = await apiRequest<{ data?: ScratchRewardItem }>(`/rewards/${id}/scratch`, {
      method: 'POST',
      timeoutMs: 10000,
    });
    return resp?.data || null;
  },
};
