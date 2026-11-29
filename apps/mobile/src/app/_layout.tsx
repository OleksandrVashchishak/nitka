import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { UpdateHint } from "@/components/app/update-hint";
import { useVersionCheck } from "@/hooks/use-version-check";
import { UpdateRequiredScreen } from "@/screens/update/update-required-screen";

export default function RootLayout() {
  const { status, storeUrl, showHint, dismissHint } = useVersionCheck();

  if (status === "required") {
    return (
      <>
        <StatusBar style="dark" />
        <UpdateRequiredScreen storeUrl={storeUrl} />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
      {showHint ? <UpdateHint storeUrl={storeUrl} onDismiss={dismissHint} /> : null}
    </>
  );
}
