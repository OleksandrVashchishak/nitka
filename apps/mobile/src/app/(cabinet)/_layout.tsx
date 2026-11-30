import { Stack } from "expo-router";

// Таби й екрани з «Ще» з'являться на кроці 1.4.
export default function CabinetLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
