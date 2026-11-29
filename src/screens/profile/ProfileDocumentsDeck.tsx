import React, { useState, useRef, useMemo, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, Dimensions, StyleSheet, LayoutChangeEvent } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { EmployeeProfile, Language, ThemeColors, PreviewPhotoData } from '../../types/delegate';
import { API_BASE_URL } from '../../services/api';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { profileScreenStyles as styles } from './profileScreenStyles';

const DOC_CACHE_DIR = `${FileSystem.cacheDirectory || ''}aams_docs_v2/`;

const getLocalCachePath = (remoteUrl: string): string => {
  const safeName = remoteUrl.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  return `${DOC_CACHE_DIR}${safeName}`;
};

const formatDocUrl = (url?: string): string | null => {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  const cleanUrl = url.replace(/^\/+/, '');
  if (cleanUrl.startsWith('uploads/')) {
    return `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/${cleanUrl}`;
  }
  return `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/uploads/${cleanUrl}`;
};

const MISSING_ISTIMARA_COPY: Record<Language, { title: string; cta: string }> = {
  ar: {
    title: 'الاستمارة ليست موجودة لهذا الدباب',
    cta: 'اضغط لتصوير وربط الاستمارة بالدباب',
  },
  en: {
    title: 'Registration (Istimara) is missing for this bike',
    cta: 'Tap to capture and link the bike registration',
  },
  ur: {
    title: 'اس بائیک کا استمارہ موجود نہیں ہے',
    cta: 'تصویر لینے اور استمارہ منسلک کرنے کے لیے دبائیں',
  },
  bn: {
    title: 'এই বাইকের ইস্তিমারা নেই',
    cta: 'ইস্তিমারার ছবি তুলে যুক্ত করতে ট্যাপ করুন',
  },
};

interface ProfileDocumentsDeckProps {
  employee: EmployeeProfile;
  activeBikeNumber: string;
  currentVehicleRegImage?: string | null;
  lang?: Language;
  colors: ThemeColors;
  isRTL: boolean;
  t: any;
  setParentScrollEnabled?: (enabled: boolean) => void;
  onPreviewPhoto: (photo: PreviewPhotoData) => void;
  onPressUploadIstimara?: () => void;
}

export const ProfileDocumentsDeck: React.FC<ProfileDocumentsDeckProps> = React.memo(({
  employee,
  activeBikeNumber,
  currentVehicleRegImage,
  lang = 'ar',
  colors,
  isRTL,
  t,
  onPreviewPhoto,
  onPressUploadIstimara,
}) => {
  const documents = useMemo(() => {
    const allDocs = [
      {
        id: 'national_id',
        title: t.idAndIqamaPhoto || 'صورة الهوية / الإقامة',
        icon: 'card-outline' as const,
        iconFamily: 'ion',
        accentColor: '#ea580c',
        badgeColor: 'rgba(59, 130, 246, 0.15)',
        url: formatDocUrl(employee.national_id_image),
      },
      {
        id: 'driving_license',
        title: t.drivingLicensePhoto || 'صورة رخصة القيادة',
        icon: 'card-account-details-outline' as const,
        iconFamily: 'material',
        accentColor: '#10b981',
        badgeColor: 'rgba(16, 185, 129, 0.15)',
        url: formatDocUrl(employee.driving_license_image),
      },
      {
        id: 'vehicle_registration',
        title: activeBikeNumber
          ? `${t.vehicleRegistrationPhoto || 'صورة استمارة الدباب'} (${activeBikeNumber})`
          : t.vehicleRegistrationPhoto || 'صورة رخصة الدباب (الاستمارة)',
        icon: 'file-document-outline' as const,
        iconFamily: 'material',
        accentColor: '#f59e0b',
        badgeColor: 'rgba(245, 158, 11, 0.15)',
        url: formatDocUrl(currentVehicleRegImage || undefined),
      },
      {
        id: 'passport',
        title: t.passportPhoto || 'صورة جواز السفر',
        icon: 'passport' as const,
        iconFamily: 'material',
        accentColor: '#8b5cf6',
        badgeColor: 'rgba(139, 92, 246, 0.15)',
        url: formatDocUrl(employee.passport_image),
      },
    ];
    return allDocs.filter((doc) => Boolean(doc.url) || (doc.id === 'vehicle_registration' && Boolean(activeBikeNumber) && Boolean(onPressUploadIstimara)));
  }, [
    employee.national_id_image,
    employee.driving_license_image,
    employee.passport_image,
    currentVehicleRegImage,
    activeBikeNumber,
    onPressUploadIstimara,
    t,
  ]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [carouselWidth, setCarouselWidth] = useState(() => Math.max(260, Math.floor(Dimensions.get('window').width - 70)));
  const [localUriMap, setLocalUriMap] = useState<Record<string, string>>({});
  const scrollRef = useRef<any>(null);

  // Cache all document images locally on device disk for instant zero-lag rendering & swiping
  useEffect(() => {
    let active = true;
    const syncLocalDocs = async () => {
      if (!FileSystem.cacheDirectory || documents.length === 0) return;
      try {
        await FileSystem.makeDirectoryAsync(DOC_CACHE_DIR, { intermediates: true }).catch(() => {});
        const nextMap: Record<string, string> = {};
        await Promise.all(
          documents.map(async (doc) => {
            if (!doc.url || !doc.url.startsWith('http')) return;
            const localPath = getLocalCachePath(doc.url);
            try {
              const info = await FileSystem.getInfoAsync(localPath);
              if (info.exists && (info.size || 0) > 1000) {
                nextMap[doc.id] = localPath;
                return;
              }
              const tmpPath = `${localPath}.tmp`;
              const dl = await FileSystem.downloadAsync(doc.url, tmpPath);
              if (dl?.status === 200 && dl.uri) {
                const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
                if (tmpInfo.exists && (tmpInfo.size || 0) > 2000) {
                  await FileSystem.moveAsync({ from: tmpPath, to: localPath });
                  nextMap[doc.id] = localPath;
                } else {
                  await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
                }
              } else {
                await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
              }
            } catch {}
          })
        );
        if (active) {
          setLocalUriMap(nextMap);
          // Prune stale cached files from previous document versions
          try {
            const activeFiles = new Set(Object.values(nextMap).map((u) => u.split('/').pop()));
            const existingFiles = await FileSystem.readDirectoryAsync(DOC_CACHE_DIR);
            await Promise.all(
              existingFiles
                .filter((f) => !activeFiles.has(f))
                .map((f) => FileSystem.deleteAsync(`${DOC_CACHE_DIR}${f}`, { idempotent: true }).catch(() => {}))
            );
          } catch {}
        }
      } catch {}
    };
    syncLocalDocs();
    return () => {
      active = false;
    };
  }, [documents]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0 && w !== carouselWidth) setCarouselWidth(w);
  };

  const safeIdx = documents.length > 0 ? Math.min(activeIdx, documents.length - 1) : 0;

  return (
    <ModuleErrorBoundary moduleName="الوثائق والمستندات" colors={colors}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.titleGroup, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View
              style={[
                styles.infoIconBox,
                { backgroundColor: colors.bg === '#000000' ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe' },
              ]}
            >
              <Ionicons name="documents-outline" size={17} color={colors.textPrimary} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              {t.officialDocuments || 'الوثائق والمستندات الرسمية'}
            </Text>
          </View>

          <View style={[styles.counterBadge, { backgroundColor: colors.primaryLight, borderColor: colors.border }]}>
            <Text style={[styles.counterBadgeText, { color: colors.textPrimary }]}>
              {documents.length > 0 ? `${safeIdx + 1} / ${documents.length}` : '0 / 0'}
            </Text>
          </View>
        </View>

        {documents.length > 0 ? (
          <View onLayout={handleLayout}>
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              disableIntervalMomentum
              nestedScrollEnabled
              directionalLockEnabled
              overScrollMode="never"
              bounces={false}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(carouselWidth, 1));
                setActiveIdx(Math.max(0, Math.min(idx, documents.length - 1)));
              }}
            >
              {documents.map((item) => (
                <View key={item.id} style={[localStyles.slide, { width: carouselWidth }]}>
                  <View style={[localStyles.docBox, { backgroundColor: colors.bg, borderColor: colors.border }]}>
                    <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row', marginTop: 0, marginBottom: 8 }]}>
                      <View style={[styles.cardIconBadge, { backgroundColor: item.badgeColor }]}>
                        {item.iconFamily === 'ion' ? (
                          <Ionicons name={item.icon as any} size={18} color={colors.textPrimary} />
                        ) : (
                          <MaterialCommunityIcons name={item.icon as any} size={18} color={colors.textPrimary} />
                        )}
                      </View>
                      <Text
                        style={[styles.cardDocTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left', flex: 1 }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                    </View>

                    {item.url ? (
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => {
                          const uri = localUriMap[item.id] || item.url;
                          if (uri) onPreviewPhoto({ url: uri, title: item.title, rotate: true });
                        }}
                        style={localStyles.imgTouch}
                      >
                        <Image
                          source={{ uri: localUriMap[item.id] || item.url! }}
                          style={localStyles.docImg}
                          resizeMode="contain"
                          fadeDuration={0}
                        />
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        activeOpacity={0.82}
                        onPress={onPressUploadIstimara}
                        style={[localStyles.missingBox, { borderColor: colors.primary + '55', backgroundColor: colors.primary + '0d' }]}
                      >
                        <Ionicons name="camera-outline" size={30} color={colors.primary} />
                        <Text style={[localStyles.missingTitle, { color: colors.textPrimary }]}>
                          {(MISSING_ISTIMARA_COPY[lang] || MISSING_ISTIMARA_COPY.ar).title}
                        </Text>
                        <Text style={[localStyles.missingBtn, { color: colors.primary }]}>
                          {(MISSING_ISTIMARA_COPY[lang] || MISSING_ISTIMARA_COPY.ar).cta}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </ScrollView>

            {documents.length > 1 && (
              <View style={localStyles.dotsRow}>
                {documents.map((doc, idx) => (
                  <TouchableOpacity
                    key={doc.id}
                    onPress={() => {
                      scrollRef.current?.scrollTo({ x: idx * carouselWidth, animated: true });
                      setActiveIdx(idx);
                    }}
                    style={[
                      localStyles.dot,
                      {
                        width: idx === safeIdx ? 20 : 7,
                        backgroundColor: idx === safeIdx ? colors.primary : colors.border,
                      },
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.cardEmptyPlaceholder, { borderColor: colors.border, height: 140, marginTop: 8 }]}>
            <Ionicons name="document-text-outline" size={32} color={colors.textSecondary} />
            <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
              {t.noDocumentPhoto || 'لا توجد وثائق مرفقة حالياً'}
            </Text>
          </View>
        )}
      </View>
    </ModuleErrorBoundary>
  );
});

const localStyles = StyleSheet.create({
  slide: { paddingHorizontal: 1 },
  docBox: { borderRadius: 16, borderWidth: 1, padding: 10 },
  imgTouch: { width: '100%', height: 190, borderRadius: 12, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  docImg: { width: '100%', height: '100%', borderRadius: 12 },
  missingBox: { width: '100%', height: 190, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', gap: 6, paddingHorizontal: 14 },
  missingTitle: { fontSize: 13.5, fontWeight: '800', textAlign: 'center' },
  missingBtn: { fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10 },
  dot: { height: 7, borderRadius: 4 },
});
