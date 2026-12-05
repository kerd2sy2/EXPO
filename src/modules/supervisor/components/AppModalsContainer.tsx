import React from 'react';
import {
  EmployeeProfile,
  WorkSession,
  PreviewPhotoData,
  Language,
  ThemeColors,
} from '../../../types/delegate';
import { translations } from '../../../constants/translations';
import { AlertModalConfig } from '../../../components/modals/common/ActionAlert';
import { DelegateWithStatus } from '../services/supervisorApi';

// Modals
import { LanguageModal } from '../../../components/modals/common/language/Language';
import { QrCodeModal } from '../../../components/modals/common/QrCode';
import { ImagePreviewModal } from '../../../components/modals/common/ImagePreview';
import { ActionAlertBottomSheet } from '../../../components/modals/common/ActionAlert';
import { DiagnosticsModal } from '../../../components/modals/common/diagnostics/Diagnostics';
import { OilChangeBottomSheet } from '../../../components/modals/fleet/OilChangeSheet';
import { PlateScannerModal } from '../../../features/plate-scanner';
import { ReportTypePickerModal } from '../modals/ReportTypePicker';
import { OperationVideoModal } from '../../../components/operation-video/OperationVideoModal';
import { DelegateQrScannerModal } from '../../../components/modals/common/qr-scanner/QrScanner';
import { ModuleErrorBoundary } from '../../../components/error-boundaries/ModuleErrorBoundary';

export interface AppModalsContainerProps {
  // QR Modal
  showQrModal: boolean;
  setShowQrModal: (visible: boolean) => void;

  // Language Modal
  showLangModal: boolean;
  setShowLangModal: (visible: boolean) => void;
  lang: Language;
  onSelectLang: (newLang: Language) => Promise<void>;

  // Photo Preview
  previewPhoto: PreviewPhotoData | null;
  setPreviewPhoto: (photo: PreviewPhotoData | null) => void;

  // Action Alert
  alertConfig: AlertModalConfig | null;
  setAlertConfig: (config: AlertModalConfig | null) => void;

  // Oil Change Alert
  oilChangeModalState: { visible: boolean; bikeNumber: string };
  setOilChangeModalState: React.Dispatch<React.SetStateAction<{ visible: boolean; bikeNumber: string }>>;

  // Diagnostics
  showDiagnosticsModal: boolean;
  setShowDiagnosticsModal: (visible: boolean) => void;

  // Plate Scanner
  showPlateScannerModal: boolean;
  onClosePlateScanner: () => void;
  onScannedPlate: (imageUri: string, base64Uri: string, plateData?: any) => Promise<void>;
  isScanningPlate: boolean;

  // Report & Advance Type Picker
  showReportModal: boolean;
  setShowReportModal: (visible: boolean) => void;
  onSelectReportAction: (action: string) => void;

  // Operation Video Modal
  showOperationVideoModal: boolean;
  setShowOperationVideoModal: (visible: boolean) => void;
  branchDelegates: DelegateWithStatus[];
  pendingSessions: WorkSession[];
  onRefreshSupervisorData: () => void;

  // Common Context
  employee: EmployeeProfile | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: typeof translations.ar;
}

export const AppModalsContainer: React.FC<AppModalsContainerProps> = React.memo(({
  showQrModal,
  setShowQrModal,
  showLangModal,
  setShowLangModal,
  lang,
  onSelectLang,
  previewPhoto,
  setPreviewPhoto,
  alertConfig,
  setAlertConfig,
  oilChangeModalState,
  setOilChangeModalState,
  showDiagnosticsModal,
  setShowDiagnosticsModal,
  showPlateScannerModal,
  onClosePlateScanner,
  onScannedPlate,
  isScanningPlate,
  showReportModal,
  setShowReportModal,
  onSelectReportAction,
  showOperationVideoModal,
  setShowOperationVideoModal,
  branchDelegates,
  pendingSessions,
  onRefreshSupervisorData,
  employee,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
  return (
    <>
      {/* Fullscreen QR Modal */}
      {showQrModal && (
        <ModuleErrorBoundary moduleName="رمز الاستجابة السريعة (QR)" fallback={null}>
          <QrCodeModal
            visible={showQrModal}
            employee={employee}
            colors={colors}
            isRTL={isRTL}
            t={t}
            onClose={() => setShowQrModal(false)}
          />
        </ModuleErrorBoundary>
      )}

      {/* Language Selector Modal */}
      {showLangModal && (
        <ModuleErrorBoundary moduleName="اختيار اللغة" fallback={null}>
          <LanguageModal
            visible={showLangModal}
            currentLang={lang}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            t={t}
            onSelectLang={onSelectLang}
            onClose={() => setShowLangModal(false)}
          />
        </ModuleErrorBoundary>
      )}

      {/* Photo Preview Lightbox Modal */}
      {previewPhoto && (
        <ModuleErrorBoundary moduleName="معاينة الصور" fallback={null}>
          <ImagePreviewModal
            previewPhoto={previewPhoto}
            colors={colors}
            isRTL={isRTL}
            onClose={() => setPreviewPhoto(null)}
          />
        </ModuleErrorBoundary>
      )}

      {/* Unified Action Alert & Permissions Bottom Sheet */}
      {alertConfig && (
        <ModuleErrorBoundary moduleName="نافذة التنبيهات" fallback={null}>
          <ActionAlertBottomSheet
            config={alertConfig}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onClose={() => setAlertConfig(null)}
          />
        </ModuleErrorBoundary>
      )}

      {/* Motorcycle Oil Change Alert Bottom Sheet */}
      {oilChangeModalState.visible && (
        <ModuleErrorBoundary moduleName="تنبيه تغيير الزيت" fallback={null}>
          <OilChangeBottomSheet
            visible={oilChangeModalState.visible}
            motorcycleNumber={oilChangeModalState.bikeNumber}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            title={t.oilChangeAlertTitle}
            message={t.oilChangeAlertMessage}
            buttonText={t.oilChangeAlertBtn}
            onClose={() => setOilChangeModalState((prev) => ({ ...prev, visible: false }))}
          />
        </ModuleErrorBoundary>
      )}

      {/* Real-time Diagnostics & Crash Tracing Modal */}
      {showDiagnosticsModal && (
        <ModuleErrorBoundary moduleName="نافذة التشخيص" fallback={null}>
          <DiagnosticsModal
            visible={showDiagnosticsModal}
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onClose={() => setShowDiagnosticsModal(false)}
          />
        </ModuleErrorBoundary>
      )}

      {/* Smart Saudi Plate Live Scanner Modal */}
      {showPlateScannerModal && (
        <ModuleErrorBoundary moduleName="ماسح اللوحات" fallback={null}>
          <PlateScannerModal
            visible={showPlateScannerModal}
            onClose={onClosePlateScanner}
            onScanned={onScannedPlate}
            isProcessing={isScanningPlate}
            isDarkMode={isDarkMode}
            lang={lang}
            t={t}
            isRTL={isRTL}
          />
        </ModuleErrorBoundary>
      )}

      {/* Report & Advance Type Picker BottomSheet Modal */}
      {showReportModal && (
        <ReportTypePickerModal
          visible={showReportModal}
          onClose={() => setShowReportModal(false)}
          onSelectAction={onSelectReportAction}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      )}

      {/* Operation Video Documentation Modal */}
      {showOperationVideoModal && (
        <OperationVideoModal
          visible={showOperationVideoModal}
          onClose={() => setShowOperationVideoModal(false)}
          branchDelegates={branchDelegates}
          pendingSessions={pendingSessions}
          onRefresh={onRefreshSupervisorData}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      )}

      {/* Delegate QR Quick-Link Scanner Modal */}
      <ModuleErrorBoundary moduleName="ماسح رمز المندوب (QR)" fallback={null}>
        <DelegateQrScannerModal
          branchDelegates={branchDelegates}
          branchId={employee?.branch_id}
          onEmployeeUpdated={onRefreshSupervisorData}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />
      </ModuleErrorBoundary>
    </>
  );
});
