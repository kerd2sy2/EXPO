import React from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../types/delegate';
import { TargetRulesScreen } from '../../edara/target/target-rules/Rules';

interface TargetRulesModalProps {
  visible: boolean;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode?: boolean;
  isRTL?: boolean;
  onOpenTargetSettings?: () => void;
}

export const TargetRulesModal: React.FC<TargetRulesModalProps> = ({
  visible,
  onClose,
  colors,
  isDarkMode = false,
  isRTL = true,
  onOpenTargetSettings,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <TargetRulesScreen
            colors={colors}
            isDarkMode={isDarkMode}
            isRTL={isRTL}
            onOpenTargetSettings={onOpenTargetSettings}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '92%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
