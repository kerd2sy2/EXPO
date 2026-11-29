import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ThemeColors, EmployeeProfile } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/ModuleErrorBoundary';
import { AhdaHomeScreen } from '../../screens/custody/AhdaHomeScreen';

interface CustodyPortalProps {
  currentUser: EmployeeProfile | null | undefined;
  colors: ThemeColors;
  isDarkMode: boolean;
  onLogout: () => void;
  onToggleTheme: () => void;
  onUpdateUser?: (updated: any) => void;
  initialAction?: string;
}

export const CustodyPortal: React.FC<CustodyPortalProps> = ({
  currentUser,
  colors,
  isDarkMode,
  onLogout,
  onToggleTheme,
  onUpdateUser,
  initialAction,
}) => {
  return (
    <ModuleErrorBoundary moduleName="بوابة العهدة المالية" colors={colors}>
      <View style={[styles.container, { backgroundColor: 'transparent' }]}>
        <AhdaHomeScreen
          currentUser={currentUser}
          colors={colors}
          isDarkMode={isDarkMode}
          onLogout={onLogout}
          onToggleTheme={onToggleTheme}
          onUpdateUser={onUpdateUser}
          initialAction={initialAction}
        />
      </View>
    </ModuleErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
