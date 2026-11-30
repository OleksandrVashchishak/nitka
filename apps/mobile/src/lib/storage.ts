// Невеликі значення, що мають пережити перезапуск апки (ключ → рядок).
// Поверх expo-secure-store, щоб не тягнути окрему бібліотеку сховища.
// Помилки сховища не повинні ламати апку, тому тут вони гасяться.
import * as SecureStore from "expo-secure-store";

export async function getItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    /* не критично */
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    /* не критично */
  }
}
