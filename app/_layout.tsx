import "./global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { AppStartupSkeleton, Button, Card, Page } from "../components/ui";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <AuthProvider>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <AppRoutes />
          </KeyboardAvoidingView>
          <StatusBar style="dark" />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppRoutes() {
  const { account, checkingSession, sessionError, retrySession } = useAuth();
  // Restore the saved session before choosing which routes are available.
  if (checkingSession) return <AppStartupSkeleton />;
  if (sessionError) {
    return (
      <Page>
        <Card className="gap-3">
          <Text className="text-sm text-danger">{sessionError}</Text>
          <Button label="Retry" onPress={retrySession} />
        </Card>
      </Page>
    );
  }
  const signedIn = Boolean(account);

  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, freezeOnBlur: true }}>
        <Stack.Protected guard={!signedIn} redirectTo="/(tabs)">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn} redirectTo="/(auth)/login">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="commissions" />
          <Stack.Screen name="developer" />
          <Stack.Screen name="recharge" />
          <Stack.Screen name="transaction/[id]" />
        </Stack.Protected>
      </Stack>
    </View>
  );
}
