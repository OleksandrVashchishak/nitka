import { Stack } from "expo-router";

// Expo Router 58 показує лише оголошені екрани.
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
    </Stack>
  );
}
