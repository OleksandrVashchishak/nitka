/** Чи змінено форму відносно знімка на момент відкриття (`useDiscardConfirm`). */
export function isFormDirty(snapshot: unknown, value: unknown) {
  return JSON.stringify(snapshot) !== JSON.stringify(value);
}
