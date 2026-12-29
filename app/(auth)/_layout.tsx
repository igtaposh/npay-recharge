import { Stack } from "expo-router";

export default function AuthLayout() {
  // The sign-in and password reset screens render their own headings.
  return <Stack screenOptions={{ headerShown: false, freezeOnBlur: true }} />;
}
