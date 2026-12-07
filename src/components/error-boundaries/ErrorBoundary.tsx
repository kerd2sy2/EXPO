import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { logDebugError } from '../../services/core/errorLogger';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    try {
      const obs = require('expo-observe');
      obs?.Observe?.captureException?.(error);
    } catch {
      // Safe fallback when ExpoAppMetrics native module is unavailable
    }
    logDebugError(
      'REACT_ERROR_BOUNDARY',
      error?.message || 'App root boundary error',
      error?.stack,
      { componentStack: errorInfo?.componentStack }
    ).catch(() => {});
  }

  private handleRestart = () => {
    this.setState({ hasError: false });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="construct-outline" size={38} color="#f97316" />
            </View>
            <Text style={styles.title}>حدث عطل مؤقت</Text>
            <Text style={styles.message}>
              نعتذر عن هذا التوقف المؤقت. يمكنك إعادة المحاولة للمتابعة بشكل طبيعي.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={this.handleRestart} activeOpacity={0.8}>
              <Ionicons name="refresh" size={18} color="#ffffff" style={styles.btnIcon} />
              <Text style={styles.buttonText}>إعادة المحاولة</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1117',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#181a22',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 22,
  },
  primaryButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ea580c',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 14,
    width: '100%',
  },
  btnIcon: {
    marginLeft: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
