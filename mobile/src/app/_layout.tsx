import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { SlyroProvider, useSlyro } from '@/context/slyro-context';

SplashScreen.preventAutoHideAsync();

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorWrap}>
          <Text style={styles.errorTitle}>Slyro Island Recovery</Text>
          <Text style={styles.errorBody}>{this.state.message}</Text>
          <Pressable
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={styles.errorBtn}>
            <Text style={styles.errorBtnText}>Reload Island</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

function RootNavigator() {
  const { hydrated, onboarded } = useSlyro();
  const segments = useSegments();

  useEffect(() => {
    if (!hydrated) return;
    void SplashScreen.hideAsync();
    const onArrival = segments[0] === 'arrival';
    if (!onboarded && !onArrival) {
      router.replace('/arrival');
    } else if (onboarded && onArrival) {
      router.replace('/');
    }
  }, [hydrated, onboarded, segments]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: SlyroTokens.bgDeep },
      }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
      <Stack.Screen name="arrival" options={{ animation: 'fade' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={DarkTheme}>
        <AppErrorBoundary>
          <SlyroProvider>
            <AnimatedSplashOverlay />
            <RootNavigator />
          </SlyroProvider>
        </AppErrorBoundary>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SlyroTokens.bgDeep,
  },
  errorWrap: {
    flex: 1,
    backgroundColor: SlyroTokens.bgDeep,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  errorTitle: {
    color: SlyroTokens.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  errorBody: {
    color: SlyroTokens.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  errorBtn: {
    backgroundColor: SlyroTokens.electricBlue,
    borderRadius: Radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  errorBtnText: {
    color: '#061224',
    fontSize: 13,
    fontWeight: '800',
  },
});
