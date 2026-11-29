import Constants from "expo-constants";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import { apiFetch } from "@/lib/client-api";
import { getItem, setItem } from "@/lib/storage";
import {
  getUpdateStatus,
  shouldShowUpdateHint,
  type AppVersionInfo,
  type UpdateStatus,
} from "@/lib/version";

const HINT_SHOWN_KEY = "fata.update-hint-shown-at";

type VersionCheck = {
  status: UpdateStatus;
  storeUrl: string;
  showHint: boolean;
  dismissHint: () => void;
};

/**
 * Перевірка версії на старті (крок 0.6). Помилка запиту апку не блокує:
 * статус лишається "none".
 */
export function useVersionCheck(): VersionCheck {
  const [status, setStatus] = useState<UpdateStatus>("none");
  const [storeUrl, setStoreUrl] = useState("");
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const current = Constants.expoConfig?.version;
      if (!current) return;
      const info = await apiFetch<AppVersionInfo | null>("/api/app/version", { silent: true }).catch(
        () => null,
      );
      const platform = Platform.OS === "ios" ? info?.ios : info?.android;
      if (!platform || cancelled) return;

      const next = getUpdateStatus(current, platform);
      setStatus(next);
      setStoreUrl(platform.storeUrl);
      if (next === "optional") {
        const lastShown = Number(await getItem(HINT_SHOWN_KEY)) || null;
        if (!cancelled && shouldShowUpdateHint(lastShown, Date.now())) setShowHint(true);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const dismissHint = useCallback(() => {
    setShowHint(false);
    void setItem(HINT_SHOWN_KEY, String(Date.now()));
  }, []);

  return { status, storeUrl, showHint, dismissHint };
}
