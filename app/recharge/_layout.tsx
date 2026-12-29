import { Stack } from "expo-router";

export default function RechargeLayout() {
  // Recharge screens provide their own headers and back controls.
  return <Stack screenOptions={{ headerShown: false, freezeOnBlur: true }} />;
}
