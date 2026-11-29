import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { logDebugError } from '../../services/core/errorLogger';

interface FeatureGuardBoundaryProps {
  children: ReactNode;
  featureName?: string;
  /** Changing resetKey automatically recovers the boundary when user switches tabs/views. */
  resetKey?: string | number;
  onRetry?: () => void;
  onBack?: () => void;
  compact?: boolean;
  colors?: {
    card?: string;
    textPrimary?: string;
    textSecondary?: string;
    border?: string;
    primary?: string;
  };
}

interface FeatureGuardBoundaryState {
  hasError: boolean;
}

export class FeatureGuardBoundary extends Component<FeatureGuardBoundaryProps, FeatureGuardBoundaryState> {
  public state: FeatureGuardBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): FeatureGuardBoundaryState {
    return { hasError: true };
  }

  public componentDidUpdate(prevProps: FeatureGuardBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const label = this.props.featureName || 'Feature';
    logDebugError(
      'REACT_ERROR_BOUNDARY',
      `[${label}] ${error?.message || 'Feature runtime error'}`,
      error?.stack,
      { feature: label, componentStack: errorInfo?.componentStack }
    ).catch(() => {});
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
    if (this.props.onRetry) {
      try {
        this.props.onRetry();
      } catch {}
    }
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const label = this.props.featureName || 'هذه الميزة';
    const cardBg = this.props.colors?.card || '#181a22';
    const textPrimary = this.props.colors?.textPrimary || '#ffffff';
    const textSecondary = this.props.colors?.textSecondary || '#9ca3af';
    const borderColor = this.props.colors?.border || 'rgba(255,255,255,0.08)';
    const primary = this.props.colors?.primary || '#ea580c';

    return (
      <View style={[styles.wrap, this.props.compact && styles.wrapCompact]}>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.iconCircle}>
            <Ionicons name="construct-outline" size={26} color="#f97316" />
          </View>
          <Text style={[styles.title, { color: textPrimary }]}>
            {label} متوقفة مؤقتاً
          </Text>
          <Text style={[styles.subtitle, { color: textSecondary }]}>
            باقي ميزات التطبيق تعمل بشكل طبيعي. يمكنك إعادة المحاولة أو الانتقال لقسم آخر.
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity style={[styles.retryBtn, { backgroundColor: primary }]} onPress={this.handleRetry} activeOpacity={0.8}>
              <Ionicons name="refresh" size={15} color="#ffffff" style={styles.iconSpace} />
              <Text style={styles.retryText}>إعادة المحاولة</Text>
            </TouchableOpacity>
            {this.props.onBack ? (
              <TouchableOpacity style={[styles.backBtn, { borderColor }]} onPress={this.props.onBack} activeOpacity={0.8}>
                <Text style={[styles.backText, { color: textPrimary }]}>العودة</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  wrapCompact: {
    flex: 0,
    padding: 10,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row-reverse',
    gap: 10,
    width: '100%',
    justifyContent: 'center',
  },
  retryBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  iconSpace: {
    marginLeft: 6,
  },
  retryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
