export {
  API_BASE_URL,
  formatImageUrl,
  loadStoredToken,
  loadStoredRefreshToken,
  setAuthToken,
  getStoredToken,
  getStoredRefreshToken,
  onSessionExpired,
  triggerSessionExpired,
  saveCachedUser,
  getCachedUser,
  setCurrentBranchId,
  getCurrentBranchId,
  resolveEffectiveBranchId,
  loadActiveBranch,
  setActiveBranch,
  getActiveBranchId,
  getActiveBranchName,
  onPermissionDenied,
  triggerPermissionDenied,
  onProfileRefreshNeeded,
  triggerProfileRefresh,
} from './api/tokenAndBranchState';

export type { BranchItem } from './api/tokenAndBranchState';

export {
  isBiometricEnabled,
  setBiometricEnabled,
  hasSavedBiometricCredentials,
  getSavedBiometricUserId,
  saveLastCredentialsForBiometrics,
  getSavedCredentialsForBiometrics,
  clearSavedBiometrics,
} from './api/biometricsStorage';

export {
  saveReturningUserPreview,
  getReturningUserPreview,
  clearReturningUserPreview,
} from './api/returningUserStorage';
export type { ReturningUserPreview } from './api/returningUserStorage';

export { refreshAuthToken, apiRequest, fetchBranches } from './api/apiClientCore';

export {
  getDeviceDisplayName,
  getDeviceOsDisplay,
  getOrCreateDeviceUUID,
  setDeviceTrustedForNationalId,
  isDeviceTrustedForNationalId,
  requestOtpApi,
  verifyOtpApi,
  changeMyPasswordApi,
  setMyPhoneApi,
  setMyLocalizedNameApi,
  updateMyLocationApi,
  sendLocationBatchApi,
  getTrustedDevicesList,
  revokeTrustedDevice,
  getStoredLanguage,
  saveStoredLanguage,
  getMyViolationsApi,
  fetchCurrentUserProfile,
  updateMyAvatar,
} from './api/deviceAndUserApi';

export type {
  TrustedDeviceItem,
  DelegateViolation,
  ViolationsApiResponse,
} from './api/deviceAndUserApi';

export {
  updateMyProfileApi,
  uploadProfileMediaApi,
  scanEmployeeDocumentApi,
  saveMyVehicleRegistrationApi,
} from './api/profileUpdateApi';
export type { UpdateMyProfilePayload } from './api/profileUpdateApi';
