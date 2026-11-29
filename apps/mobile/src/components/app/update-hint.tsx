import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type UpdateHintProps = {
  storeUrl: string;
  onDismiss: () => void;
};

// Ненав'язлива підказка про нову версію (крок 0.6). Стилі — крок 1.1.
export function UpdateHint({ storeUrl, onDismiss }: UpdateHintProps) {
  return (
    <SafeAreaView edges={["bottom"]} style={styles.root} testID="update-hint">
      <View style={styles.row}>
        <Text style={styles.text}>Доступна нова версія fata.studio</Text>
        {storeUrl ? (
          <Pressable
            accessibilityRole="button"
            testID="update-hint-store"
            onPress={() => {
              onDismiss();
              void Linking.openURL(storeUrl);
            }}
          >
            <Text>Оновити</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрити"
          testID="update-hint-close"
          onPress={onDismiss}
        >
          <Text>✕</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  text: {
    flex: 1,
  },
});
