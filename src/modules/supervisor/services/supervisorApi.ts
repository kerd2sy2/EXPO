export {
  isDeliveryDelegate,
  isEmployeeInBranch,
} from './supervisorTypes';

export type {
  BranchStats,
  ServerDashboardStats,
  DelegateWithStatus,
  SupervisorStartShiftParams,
  SupervisorEndShiftParams,
  ReviewSessionParams,
  OperationVideo,
  UploadOperationVideoParams,
  PendingAdvanceRequest,
  CreateEmployeeReportParams,
  PendingMaintenanceRequest,
} from './supervisorTypes';

import { supervisorDelegatesApi } from './supervisorDelegatesApi';
import { supervisorRequestsAndMediaApi } from './supervisorRequestsAndMediaApi';

export const supervisorApi = {
  ...supervisorDelegatesApi,
  ...supervisorRequestsAndMediaApi,
};
