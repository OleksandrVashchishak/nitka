// Шторка (bottom sheet) — мобільна заміна CabinetOverlay / дроверів / меню «Ще»
// (DESIGN-SYSTEM.md, розділ 4). Закривається свайпом вниз, тапом по фону й
// системною «Назад» на Android (DEV-RULES §7). Висота — за вмістом.
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cabinet, radii, spacing } from "@/theme";

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Фон панелі (за замовчуванням білий) */
  backgroundColor?: string;
  testID?: string;
};

const HANDLE_WIDTH = 36;

export function Sheet({ open, onClose, children, backgroundColor = cabinet.surface, testID }: SheetProps) {
  const ref = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  // Кожне відкриття — новий екземпляр модалки (key = session). Інакше запізнілий
  // onDismiss попереднього закриття (напр. коли поверх відкрився екран) закриває
  // щойно відкриту шторку. Модалку тримаємо змонтованою лише поки вона показана.
  const [session, setSession] = useState(0);
  const [mounted, setMounted] = useState(open);
  const [prevOpen, setPrevOpen] = useState(open);
  const openRef = useRef(open);
  const sessionRef = useRef(session);

  // Відкриття: новий екземпляр (оновлення стану під час рендеру при зміні prop).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSession((value) => value + 1);
      setMounted(true);
    }
  }

  useEffect(() => {
    openRef.current = open;
    if (!open) ref.current?.dismiss();
  }, [open]);

  useEffect(() => {
    sessionRef.current = session;
    if (mounted && openRef.current) ref.current?.present();
  }, [mounted, session]);

  // onDismiss прив'язаний до свого екземпляра: запізніле закриття старого (напр. екран
  // табів був «заморожений», поки зверху відкритий розділ) нове відкриття не чіпає.
  const dismissFor = (id: number) => () => {
    if (id !== sessionRef.current) return;
    setMounted(false);
    // Закрив користувач (свайп, фон) — повідомляємо батька; якщо закрив батько — він уже знає.
    if (openRef.current) onClose();
  };

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [open, onClose]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
        style={[props.style, styles.backdrop]}
        opacity={1}
      />
    ),
    [],
  );

  if (!mounted) return null;

  return (
    <BottomSheetModal
      key={session}
      ref={ref}
      enableDynamicSizing
      enablePanDownToClose
      onDismiss={dismissFor(session)}
      backdropComponent={renderBackdrop}
      backgroundStyle={[styles.background, { backgroundColor }]}
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetView style={{ paddingBottom: insets.bottom + spacing.x3 }} testID={testID}>
        {children}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: cabinet.moreBackdrop,
  },
  background: {
    borderTopLeftRadius: radii.x3,
    borderTopRightRadius: radii.x3,
  },
  handle: {
    width: HANDLE_WIDTH,
    backgroundColor: cabinet.lineStrong,
  },
});
