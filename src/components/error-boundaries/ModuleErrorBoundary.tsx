import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { logDebugError } from '../../services/core/errorLogger';

interface Props {
  children: ReactNode;
  moduleName?: string;
  resetKey?: string | number;
  onReset?: () => void;
  fallback?: ReactNode;
  colors?: {
    bg?: string;
    card?: string;
    textPrimary?: string;
    textSecondary?: string;
    border?: string;
    primary?: string;
    errorBg?: string;
    errorText?: string;
  };
}

interface State {
  hasError: boolean;
}

export class ModuleErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const moduleName = this.props.moduleName || 'GeneralModule';
    logDebugError(
      'REACT_ERROR_BOUNDARY',
      `[${moduleName}] ${error?.message || 'Error in module'}`,
      error?.stack,
      { module: moduleName, componentStack: errorInfo?.componentStack }
    ).catch(() => {});
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
    if (this.props.onReset) {
      try {
        this.props.onReset();
      } catch {}
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const moduleName = this.props.moduleName || 'هذه الميزة';
      const cardBg = this.props.colors?.card || '#16161a';
      const textPrimary = this.props.colors?.textPrimary || '#ffffff';
      const textSecondary = this.props.colors?.textSecondary || '#9ca3af';
      const borderColor = this.props.colors?.border || '#27272e';
      const primaryColor = this.props.colors?.primary || '#ea580c';

      return (
        <View style={[styles.moduleCard, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.headerRow}>
            <View style={styles.iconWrap}>
              <Ionicons name="construct-outline" size={24} color="#f97316" />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={[styles.title, { color: textPrimary }]}>
                عطل مؤقت في {moduleName}
              </Text>
              <Text style={[styles.subtitle, { color: textSecondary }]}>
                باقي أجزاء التطبيق تعمل بشكل طبيعي
              </Text>
            </View>
          </View>

          <Text style={[styles.description, { color: textSecondary }]}>
            هذه الميزة غير متاحة حالياً بسبب عطل مؤقت. يمكنك استخدام باقي التطبيق أو إعادة المحاولة.
          </Text>

          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: primaryColor }]}
            onPress={this.handleRetry}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh" size={16} color="#ffffff" style={styles.btnIcon} />
            <Text style={styles.retryBtnText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  moduleCard: {
    margin: 16,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'right',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    textAlign: 'right',
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'right',
    marginBottom: 16,
  },
  retryBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  btnIcon: {
    marginLeft: 6,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
