import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import {
  Vazirmatn_300Light,
  Vazirmatn_400Regular,
  Vazirmatn_500Medium,
  Vazirmatn_600SemiBold,
  Vazirmatn_700Bold,
} from '@expo-google-fonts/vazirmatn';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ToastProvider } from './src/components/FeedbackToast';
import { MobilePreviewShell } from './src/components/MobilePreviewShell';
import { MoodModalProvider } from './src/components/MoodQuickModal';
import { DatabaseProvider } from './src/db/DatabaseContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { colors } from './src/theme/colors';
import { initializeRTL } from './src/theme/rtl';

// Apply RTL direction immediately before first render
initializeRTL();

export default function App() {
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Font.loadAsync({
          Vazirmatn_300Light,
          Vazirmatn_400Regular,
          Vazirmatn_500Medium,
          Vazirmatn_600SemiBold,
          Vazirmatn_700Bold,
        });
      } catch {
        // Fallback gracefully to system / CSS Vazirmatn font
      } finally {
        if (mounted) {
          setFontsReady(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (!fontsReady) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={colors.backgroundDeep} />
      <DatabaseProvider>
        <MobilePreviewShell>
          <SafeAreaView
            style={styles.safeArea}
            edges={['top', 'right', 'left']}
          >
            <ToastProvider>
              <MoodModalProvider>
                <RootNavigator />
              </MoodModalProvider>
            </ToastProvider>
          </SafeAreaView>
        </MobilePreviewShell>
      </DatabaseProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
