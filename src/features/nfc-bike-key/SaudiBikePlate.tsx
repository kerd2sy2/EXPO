import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SaudiMotorcyclePlate } from '../../components/ui/SaudiMotorcyclePlate';

interface SaudiBikePlateProps {
  digits: string;
  letters: string;
  isDarkMode: boolean;
  scale?: number;
  isScanning?: boolean;
  pulseAnim?: Animated.Value;
  accentColor?: string;
}

/**
 * Renders the authentic Saudi License Plate visual for NFC Bike-Key screens,
 * optionally showing a clean animated NFC wave badge when scanning.
 */
export const SaudiBikePlate: React.FC<SaudiBikePlateProps> = ({
  digits,
  letters,
  isDarkMode,
  scale = 0.88,
  isScanning = false,
  pulseAnim,
  accentColor = '#ea580c',
}) => {
  const iconInk = isDarkMode ? '#F5F5F5' : '#212121';
  const waveBg = isDarkMode ? 'rgba(255, 141, 76, 0.22)' : '#ffe8d9';

  return (
    <View style={styles.wrap}>
      <View style={[styles.plateHolder, isScanning && styles.scanningPlateOpacity]}>
        <SaudiMotorcyclePlate
          digits={digits}
          letters={letters}
          editable={false}
          isDarkMode={isDarkMode}
          scale={scale}
          hidePlaceholders={!isScanning}
        />
      </View>

      {isScanning && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveOverlay,
            {
              backgroundColor: waveBg,
              borderColor: accentColor + '55',
              transform: pulseAnim ? [{ scale: pulseAnim }] : undefined,
            },
          ]}
        >
          <MaterialCommunityIcons name="nfc-variant" size={28} color={iconInk} />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  plateHolder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanningPlateOpacity: {
    opacity: 0.92,
  },
  waveOverlay: {
    position: 'absolute',
    bottom: -14,
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
});
