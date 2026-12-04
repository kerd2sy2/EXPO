import React from 'react';
import { View, Pressable, Image, Modal, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, ThemeColors } from '../../../types/delegate';
import { useBrandLogo } from '../../../hooks/app/useBrandLogo';

interface QrCodeModalProps {
  visible: boolean;
  employee: EmployeeProfile | null;
  colors: ThemeColors;
  isRTL: boolean;
  t: any;
  onClose: () => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({
  visible,
  employee,
  colors,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { logoSource } = useBrandLogo();

  return (
    <Modal
      visible={Boolean(visible && employee)}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        {employee ? (
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom, 24) + 42,
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: colors.border }]} />

            <View style={styles.qrCardSurface}>
              <View style={styles.qrCodeWrapper}>
                <Image
                  source={{
                    uri: `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(
                      employee.id
                    )}&margin=2&ecc=H`,
                  }}
                  style={styles.qrCodeImage}
                  resizeMode="contain"
                />
                <View style={styles.qrLogoBacking}>
                  <Image
                    source={logoSource}
                    style={styles.qrLogo}
                    resizeMode="contain"
                  />
                </View>
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    marginBottom: 24,
  },
  qrCardSurface: {
    backgroundColor: '#ffffff',
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  qrCodeWrapper: {
    width: 245,
    height: 245,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrCodeImage: {
    width: 245,
    height: 245,
  },
  qrLogoBacking: {
    position: 'absolute',
    width: 60,
    height: 60,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrLogo: {
    width: 46,
    height: 46,
  },
});
