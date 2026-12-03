// Порт responsible-avatar.tsx: коло 18×18 з першою літерою; «Обоє» — дві аватарки з накладанням;
// TaskResponsibleAvatar — відповідальний задачі (owner / partner / both / other / none).
import { StyleSheet, View } from "react-native";

import type { TaskAssignee } from "@/lib/dashboard-api";
import { brand, cabinet } from "@/theme";
import { Text } from "@/ui/text";

export type ResponsibleTone = "owner" | "partner" | "other" | "none" | "parents_owner" | "parents_partner";

const SIZE = 18;
const DUO_OVERLAP = -8.5; // .responsible-avatar-duo .is-partner { margin-left: -8.5px }
const RING = 1;

const TONE: Record<ResponsibleTone, { background: string; color: string }> = {
  owner: { background: brand.olive, color: cabinet.surface }, // #c4cc8e
  partner: { background: brand.lavender, color: cabinet.surface }, // #b8b4d8
  other: { background: cabinet.avatarOther, color: cabinet.surface }, // .is-other
  none: { background: cabinet.avatarNone, color: cabinet.text }, // .is-none
  parents_owner: { background: cabinet.avatarParentsOwner, color: cabinet.surface },
  parents_partner: { background: cabinet.avatarParentsPartner, color: cabinet.surface },
};

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

type AvatarProps = { name?: string; letter?: string; tone: ResponsibleTone };

export function ResponsibleAvatar({ name, letter, tone }: AvatarProps) {
  const mark = letter ?? (name ? initial(name) : tone === "none" ? "—" : "?");
  return (
    <View style={[styles.avatar, { backgroundColor: TONE[tone].background }]}>
      <Text variant="avatar" color={TONE[tone].color}>
        {mark}
      </Text>
    </View>
  );
}

export function ResponsibleAvatarDuo({ ownerName, partnerName }: { ownerName: string; partnerName: string }) {
  return (
    <View style={styles.duo} accessibilityLabel="Обоє">
      <ResponsibleAvatar name={ownerName} tone="owner" />
      <View style={styles.duoTop}>
        <ResponsibleAvatar name={partnerName} tone="partner" />
      </View>
    </View>
  );
}

type TaskAvatarProps = { who: TaskAssignee; ownerName: string; partnerName: string; otherName?: string | null };

/** Бейдж відповідального задачі; «Ніхто» — нічого. */
export function TaskResponsibleAvatar({ who, ownerName, partnerName, otherName }: TaskAvatarProps) {
  if (who === "both") return <ResponsibleAvatarDuo ownerName={ownerName} partnerName={partnerName} />;
  if (who === "none") return null;
  if (who === "other") {
    const name = otherName?.trim();
    return (
      <View accessibilityLabel={name || "Хтось інший"}>
        <ResponsibleAvatar tone="other" name={name || undefined} letter={name ? undefined : "?"} />
      </View>
    );
  }
  const name = who === "owner" ? ownerName : partnerName;
  return (
    <View accessibilityLabel={name}>
      <ResponsibleAvatar name={name} tone={who} />
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  duo: {
    flexDirection: "row",
    alignItems: "center",
  },
  duoTop: {
    marginLeft: DUO_OVERLAP,
    borderRadius: SIZE / 2 + RING,
    borderWidth: RING,
    borderColor: cabinet.surface,
  },
});
