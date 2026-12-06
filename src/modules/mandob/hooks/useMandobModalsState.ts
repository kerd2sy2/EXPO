import { useState, useRef, useCallback } from 'react';
import { Animated } from 'react-native';
import { SuccessModalData, PreviewPhotoData } from '../../../types/delegate';
import { AlertModalConfig } from '../../../components/modals/common/ActionAlert';

export function useMandobModalsState(mainScrollRef: React.MutableRefObject<any>) {
  const [showPlateScannerModal, setShowPlateScannerModal] = useState(false);
  const [oilChangeModalState, setOilChangeModalState] = useState<{ visible: boolean; bikeNumber: string }>({
    visible: false,
    bikeNumber: '',
  });
  const [confettiKey, setConfettiKey] = useState(0);
  const [showHomeConfetti, setShowHomeConfetti] = useState(false);
  const [showAddNameSheet, setShowAddNameSheet] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showNotificationsSheet, setShowNotificationsSheet] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [showLangModal, setShowLangModal] = useState(false);

  const [previewPhoto, setPreviewPhoto] = useState<PreviewPhotoData | null>(null);
  const [successModalData, setSuccessModalData] = useState<SuccessModalData | null>(null);
  const [alertConfig, setAlertConfig] = useState<AlertModalConfig | null>(null);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(600)).current;

  const closeSuccessModal = useCallback(
    (callback?: () => void) => {
      Animated.parallel([
        Animated.timing(backdropOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(sheetTranslateY, { toValue: 600, duration: 220, useNativeDriver: true }),
      ]).start(() => {
        setSuccessModalData(null);
        if (callback) callback();
        setTimeout(() => mainScrollRef.current?.scrollTo({ y: 0, animated: false }), 60);
      });
    },
    [backdropOpacity, sheetTranslateY, mainScrollRef]
  );

  const triggerConfetti = useCallback(() => {
    setConfettiKey((k) => k + 1);
    setShowHomeConfetti(true);
  }, []);

  return {
    showPlateScannerModal, setShowPlateScannerModal,
    oilChangeModalState, setOilChangeModalState,
    confettiKey, showHomeConfetti, setShowHomeConfetti, triggerConfetti,
    showAddNameSheet, setShowAddNameSheet,
    showQrModal, setShowQrModal,
    showNotificationsSheet, setShowNotificationsSheet,
    unreadNotifCount, setUnreadNotifCount,
    showLangModal, setShowLangModal,
    previewPhoto, setPreviewPhoto,
    successModalData, setSuccessModalData,
    alertConfig, setAlertConfig,
    backdropOpacity, sheetTranslateY,
    closeSuccessModal,
  };
}
