// Jest: expo-secure-store у пам'яті (нативної частини в тестах немає).
const store = new Map<string, string>();

export async function getItemAsync(key: string) {
  return store.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string) {
  store.set(key, value);
}

export async function deleteItemAsync(key: string) {
  store.delete(key);
}

/** Тільки для тестів: очистити сховище між кейсами. */
export function __reset() {
  store.clear();
}
