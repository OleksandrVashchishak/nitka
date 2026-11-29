import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type UpdateRequiredScreenProps = {
  storeUrl: string;
};

// Блокувальний екран (крок 0.6): версія нижча за minSupported. Стилі — крок 1.1.
export function UpdateRequiredScreen({ storeUrl }: UpdateRequiredScreenProps) {
  return (
    <SafeAreaView style={styles.root} testID="update-required">
      <View style={styles.content}>
        <Text accessibilityRole="header">Потрібне оновлення</Text>
        <Text>Ця версія fata.studio застаріла. Оновіть застосунок, щоб продовжити.</Text>
      </View>
      {storeUrl ? (
        <Pressable
          accessibilityRole="button"
          testID="update-required-store"
          onPress={() => void Linking.openURL(storeUrl)}
        >
          <Text>Оновити</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
