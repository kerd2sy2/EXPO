import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PreviewPhotoData, ThemeColors } from '../../../types/delegate';
import { API_BASE_URL } from '../../../services/api';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ImagePreviewModalProps {
  previewPhoto: PreviewPhotoData | null;
  colors: ThemeColors;
  isRTL: boolean;
  onClose: () => void;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  previewPhoto,
  colors,
  isRTL,
  onClose,
}) => {
  const [rotation, setRotation] = useState<number>(previewPhoto?.rotate ? 90 : 0);

  useEffect(() => {
    setRotation(previewPhoto?.rotate ? 90 : 0);
  }, [previewPhoto]);

  if (!previewPhoto) return null;

  const formatDocUrl = (url?: string) => {
    if (!url) return '';
    if (
      url.startsWith('http') ||
      url.startsWith('data:') ||
      url.startsWith('file://') ||
      url.startsWith('content://')
    ) {
      return url;
    }
    const cleanUrl = url.replace(/^\/+/, '');
    if (cleanUrl.startsWith('uploads/')) {
      return `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/${cleanUrl}`;
    }
    return `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/uploads/${cleanUrl}`;
  };

  const photoUrl = formatDocUrl(previewPhoto.url);

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const isRotated = rotation % 180 !== 0;

  return (
    <Modal
      visible={!!previewPhoto}
      transparent={false}
      animationType="fade"
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.fullScreenContainer}>
        {/* Floating Top Controls */}
        <View style={[styles.floatingControls, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          {/* Rotate Button */}
          <TouchableOpacity
            onPress={handleRotate}
            style={styles.floatingActionBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="refresh" size={22} color="#ffffff" />
          </TouchableOpacity>

          {/* Close Button */}
          <TouchableOpacity
            onPress={onClose}
            style={styles.floatingActionBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Full-bleed Vertical Document Viewer Area */}
        <View style={styles.documentViewerArea}>
          <Image
            source={{ uri: photoUrl }}
            fadeDuration={0}
            style={[
              styles.fullDocumentImage,
              isRotated
                ? {
                    width: SCREEN_HEIGHT,
                    height: SCREEN_WIDTH,
                  }
                : {
                    width: SCREEN_WIDTH,
                    height: SCREEN_HEIGHT,
                  },
              {
                transform: [{ rotate: `${rotation}deg` }],
              },
            ]}
            resizeMode="contain"
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  floatingControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 50,
    justifyContent: 'space-between',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  floatingActionBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  documentViewerArea: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  fullDocumentImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
});
