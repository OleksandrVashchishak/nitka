// Порт responsible-avatar.tsx: коло 18×18 з першою літерою; «Обоє» — дві аватарки з накладанням.
import { StyleSheet, View } from "react-native";

import { brand, cabinet } from "@/theme";
import { Text } from "@/ui/text";

export type ResponsibleTone = "owner" | "partner";

const SIZE = 18;
const DUO_OVERLAP = -8.5; // .responsible-avatar-duo .is-partner { margin-left: -8.5px }
const RING = 1;

const TONE_COLOR: Record<ResponsibleTone, string> = {
  owner: brand.olive, // #c4cc8e
  partner: brand.lavender, // #b8b4d8
};

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function ResponsibleAvatar({ name, tone }: { name: string; tone: ResponsibleTone }) {
  return (
    <View style={[styles.avatar, { backgroundColor: TONE_COLOR[tone] }]}>
      <Text variant="avatar" color={cabinet.surface}>
        {initial(name)}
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
