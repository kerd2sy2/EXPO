import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  Linking,
  Platform,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { ThemeColors } from '../../../types/delegate';

export type AlertModalType =
  | 'camera_permission'
  | 'location_permission'
  | 'warning'
  | 'error'
  | 'confirm'
  | 'success'
  | 'info'
  | 'oil_change';

export interface AlertModalConfig {
  type: AlertModalType;
  title: string;
  message: string;
  primaryButtonText?: string;
  secondaryButtonText?: string;
  onPrimaryPress?: () => void;
  onSecondaryPress?: () => void;
  iconName?: string;
  autoCloseMs?: number;
}

type GlobalAlertListener = (config: AlertModalConfig | null) => void;
let globalAlertListener: GlobalAlertListener | null = null;

export const showBottomAlert = (config: AlertModalConfig) => {
  if (globalAlertListener) {
    globalAlertListener(config);
  }
};

interface ActionAlertBottomSheetProps {
  config: AlertModalConfig | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const ActionAlertBottomSheet: React.FC<ActionAlertBottomSheetProps> = ({
  config,
  colors,
  isDarkMode,
  isRTL,
  onClose,
}) => {
  const [internalConfig, setInternalConfig] = useState<AlertModalConfig | null>(null);
  const activeConfig = config || internalConfig;

  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const autoCloseTimerRef = useRef<any>(null);

  useEffect(() => {
    globalAlertListener = (nextConfig) => {
      setInternalConfig(nextConfig);
    };
    return () => {
      globalAlertListener = null;
    };
  }, []);

  useEffect(() => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }

    if (activeConfig) {
      sheetTranslateY.setValue(SCREEN_HEIGHT);
      backdropAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(sheetTranslateY, {
          toValue: 0,
          bounciness: 4,
          speed: 14,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (activeConfig.autoCloseMs && activeConfig.autoCloseMs > 0) {
          autoCloseTimerRef.current = setTimeout(() => {
            handleClose(() => {
              if (activeConfig.onPrimaryPress) activeConfig.onPrimaryPress();
            });
          }, activeConfig.autoCloseMs);
        }
      });
    } else {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: SCREEN_HEIGHT,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }

    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
    };
  }, [activeConfig]);

  if (!activeConfig) return null;

  const handleClose = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: SCREEN_HEIGHT,
        duration: 190,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setInternalConfig(null);
      onClose();
      if (callback) callback();
    });
  };

  const handlePrimary = () => {
    if (activeConfig.type === 'camera_permission' || activeConfig.type === 'location_permission') {
      if (activeConfig.onPrimaryPress) {
        activeConfig.onPrimaryPress();
      } else {
        Linking.openSettings().catch(() => {});
      }
      handleClose();
    } else {
      handleClose(() => {
        if (activeConfig.onPrimaryPress) activeConfig.onPrimaryPress();
      });
    }
  };

  const handleSecondary = () => {
    handleClose(() => {
      if (activeConfig.onSecondaryPress) activeConfig.onSecondaryPress();
    });
  };

  // Icon, color and default buttons configuration based on modal type
  let iconComponent = <Ionicons name="alert-circle" size={32} color={colors.primary} />;
  let lottieSource: any = null;
  let iconBg = colors.primaryLight;
  let primaryBtnColor = colors.primary;
  let defaultPrimaryText = isRTL ? 'حسناً' : 'OK';
  let defaultSecondaryText = isRTL ? 'إلغاء' : 'Cancel';

  switch (activeConfig.type) {
    case 'camera_permission':
      iconComponent = <Ionicons name="camera" size={32} color="#ea580c" />;
      iconBg = isDarkMode ? 'rgba(234, 88, 12, 0.18)' : '#fff7ed';
      primaryBtnColor = '#ea580c';
      defaultPrimaryText = isRTL ? 'فتح إعدادات الهاتف' : 'Open Settings';
      break;
    case 'location_permission':
      iconComponent = <Ionicons name="navigate" size={32} color="#10b981" />;
      iconBg = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#ecfdf5';
      primaryBtnColor = '#10b981';
      defaultPrimaryText = isRTL ? 'سماح بالوصول للموقع' : 'Allow Location';
      break;
    case 'warning':
      lottieSource = require('../../../../assets/animations/json/alert_attention.json');
      iconComponent = <Ionicons name="warning" size={32} color="#eab308" />;
      iconBg = isDarkMode ? 'rgba(234, 179, 8, 0.18)' : '#fef9c3';
      primaryBtnColor = '#eab308';
      defaultPrimaryText = isRTL ? 'فهمت' : 'Got it';
      break;
    case 'error':
      lottieSource = require('../../../../assets/animations/json/alert_error.json');
      iconComponent = <Ionicons name="close-circle" size={32} color="#ef4444" />;
      iconBg = isDarkMode ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2';
      primaryBtnColor = '#ef4444';
      defaultPrimaryText = isRTL ? 'إغلاق' : 'Close';
      break;
    case 'success':
      lottieSource = require('../../../../assets/animations/json/alert_success.json');
      iconComponent = <Ionicons name="checkmark-circle" size={32} color="#10b981" />;
      iconBg = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#ecfdf5';
      primaryBtnColor = '#10b981';
      defaultPrimaryText = isRTL ? 'حسناً' : 'OK';
      break;
    case 'confirm':
      lottieSource = require('../../../../assets/animations/json/alert_attention.json');
      iconComponent = <Ionicons name="help-circle" size={32} color="#ea580c" />;
      iconBg = isDarkMode ? 'rgba(234, 88, 12, 0.18)' : '#fff7ed';
      primaryBtnColor = '#ef4444';
      defaultPrimaryText = isRTL ? 'تأكيد' : 'Confirm';
      break;
    case 'oil_change':
      lottieSource = require('../../../../assets/animations/lottie/oil_maintenance.lottie');
      iconComponent = <Ionicons name="construct" size={32} color="#ea580c" />;
      iconBg = isDarkMode ? 'rgba(234, 88, 12, 0.18)' : '#fff7ed';
      primaryBtnColor = '#ea580c';
      defaultPrimaryText = isRTL ? 'فهمت، سأراجع المشرف' : 'OK, Contact Supervisor';
      break;
  }

  const primaryLabel = activeConfig.primaryButtonText || defaultPrimaryText;
  const hasSecondary = Boolean(
    activeConfig.secondaryButtonText ||
      activeConfig.onSecondaryPress ||
      activeConfig.type.includes('permission') ||
      activeConfig.type === 'confirm'
  );
  const secondaryLabel = activeConfig.secondaryButtonText || defaultSecondaryText;

  return (
    <Modal
      visible={Boolean(activeConfig)}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => handleClose()}
    >
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => handleClose()}
        />
        <Animated.View
          style={[
            styles.sheetCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          {/* Top Handle Indicator */}
          <View style={styles.handleWrap}>
            <View style={[styles.handleBar, { backgroundColor: isDarkMode ? '#3f3f46' : '#cbd5e1' }]} />
          </View>

          {/* Icon Circle with Glow or Lottie */}
          {lottieSource ? (
            <View style={styles.lottieWrap}>
              <LottieView
                source={lottieSource}
                autoPlay
                loop={false}
                style={{ width: 175, height: 95 }}
                resizeMode="contain"
              />
            </View>
          ) : (
            <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
              {iconComponent}
            </View>
          )}

          {/* Title */}
          <Text style={[styles.title, { color: colors.textPrimary, textAlign: 'center' }]}>
            {activeConfig.title}
          </Text>

          {/* Message */}
          <Text style={[styles.message, { color: colors.textSecondary, textAlign: 'center' }]}>
            {activeConfig.message}
          </Text>

          {/* Action Buttons */}
          <View style={[styles.buttonsContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            {hasSecondary && (
              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
                onPress={handleSecondary}
                activeOpacity={0.75}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
                  {secondaryLabel}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: primaryBtnColor, flex: hasSecondary ? 1.5 : 1 }]}
              onPress={handlePrimary}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>{primaryLabel}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
  },
  handleWrap: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 8,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  lottieWrap: {
    width: '100%',
    height: 95,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
    paddingHorizontal: 10,
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    marginBottom: 22,
    paddingHorizontal: 12,
  },
  buttonsContainer: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
