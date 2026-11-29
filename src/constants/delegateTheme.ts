import { Language, ThemeColors } from '../types/delegate';

/** Signature Coral Orange (#FF8D4C) -> Burnt Orange (#E15200) gradient for primary buttons & hero CTAs */
export const AAMS_BUTTON_GRADIENT: Record<string, any> = {
  backgroundColor: '#e15200',
  experimental_backgroundImage: 'linear-gradient(90deg, #ff8d4c 0%, #e15200 100%)',
};

export function getDelegateThemeColors(isDarkMode: boolean): ThemeColors {
  return isDarkMode
    ? {
        bg: '#000000',
        headerBg: '#0d0d0f',
        card: '#141416',
        cardHeader: '#1c1c1f',
        textPrimary: '#f5f5f5',
        textSecondary: '#9e9e9e',
        border: '#26262a',
        primary: '#e15200',
        primaryLight: 'rgba(255, 255, 255, 0.07)',
        primaryText: '#f5f5f5',
        accent: '#ff8d4c',
        accentLight: 'rgba(255, 255, 255, 0.08)',
        inputBg: '#0c0c0e',
        inputBorder: '#2e2e33',
        warningBg: 'rgba(234, 179, 8, 0.14)',
        warningBorder: 'rgba(234, 179, 8, 0.28)',
        warningText: '#fde047',
        errorBg: 'rgba(239, 68, 68, 0.14)',
        errorText: '#fca5a5',
      }
    : {
        bg: '#f7f7f8',
        headerBg: '#ffe2ce',
        card: '#ffffff',
        cardHeader: '#f3f4f6',
        textPrimary: '#212121',
        textSecondary: '#6b7280',
        border: '#e5e7eb',
        primary: '#e15200',
        primaryLight: '#f3f4f6',
        primaryText: '#212121',
        accent: '#ff8d4c',
        accentLight: '#f3f4f6',
        inputBg: '#ffffff',
        inputBorder: '#d1d5db',
        warningBg: '#fef9c3',
        warningBorder: '#facc15',
        warningText: '#854d0e',
        errorBg: '#fee2e2',
        errorText: '#ef4444',
      };
}

export function formatDelegateTimeStr(isoString?: string, lang: Language = 'ar'): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function formatDelegateDateStr(isoString?: string, lang: Language = 'ar'): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return isoString;
  }
}

