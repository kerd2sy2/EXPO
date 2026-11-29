import React from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ShutterButtonProps {
  onPress: () => void;
  isBusy: boolean;
}

export const ShutterButton: React.FC<ShutterButtonProps> = ({ onPress, isBusy }) => {
  return (
    <View style={styles.shutterRow}>
      <TouchableOpacity
        style={[styles.shutterBtn, isBusy && styles.shutterBtnBusy]}
        onPress={onPress}
        disabled={isBusy}
        activeOpacity={0.85}
      >
        <View style={[styles.shutterInnerCircle, isBusy && styles.shutterInnerBusy]}>
          {isBusy ? (
            <ActivityIndicator color="#ffffff" size="large" />
          ) : (
            <Ionicons name="scan" size={28} color="#ffffff" />
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  shutterRow: {
    alignItems: 'center',
    marginBottom: 10,
  },
  shutterBtn: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(249, 115, 22, 0.18)',
    borderWidth: 3,
    borderColor: '#f97316',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterBtnBusy: {
    borderColor: '#ea580c',
  },
  shutterInnerCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#f97316',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInnerBusy: {
    backgroundColor: '#ea580c',
  },
});
