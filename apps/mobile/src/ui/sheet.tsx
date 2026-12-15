// Шторка (bottom sheet) — мобільна заміна CabinetOverlay / дроверів / меню «Ще»
// (DESIGN-SYSTEM.md, розділ 4). Закривається свайпом вниз, тапом по фону й
// системною «Назад» на Android (DEV-RULES §7). Висота — за вмістом.
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetModalProvider,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetBackdropProps,
  type BottomSheetFooterProps,
} from "@gorhom/bottom-sheet";
import {
  Children,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { BackHandler, Keyboard, Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { FullWindowOverlay } from "react-native-screens";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cabinet, radii, spacing } from "@/theme";
import { sheet } from "@/theme/motion";

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Фон панелі (за замовчуванням білий) */
  backgroundColor?: string;
  /** Закріплена шапка (заголовок + закрити) — не прокручується */
  header?: ReactNode;
  /** Закріплений низ (кнопки дій) */
  footer?: ReactNode;
  /** Вміст довший за екран — прокрутка всередині шторки */
  scrollable?: boolean;
  /**
   * На всю висоту (форми). Прокрутку з клавіатурою веде сам вміст
   * (KeyboardAwareScrollView), тому жест по вмісту шторку не тягне —
   * закриття: свайп за ручку, «Скасувати»/✕, «Назад» на Android.
   */
  fullHeight?: boolean;
  /**
   * У формі є незбережені зміни: свайп шторку не закриває, а тап по фону й «Назад»
   * лише кличуть `onClose` — той питає «Скасувати зміни?» (`useDiscardConfirm`, QA-BUGS №32).
   */
  preventDismiss?: boolean;
  testID?: string;
};

const HANDLE_WIDTH = 36;
/**
 * Закріплений низ форми-шторки («Скасувати / Зберегти») їде над клавіатурою (QA-BUGS №12).
 * Поки лише Android: там низ ховався під клавіатурою. На iOS шторку веде Мак —
 * увімкнути й там після перевірки на айфоні.
 */
const STICKY_FOOTER = Platform.OS === "android";

/** Скільки над клавіатурою займає закріплений низ шторки (0 — низ лишається внизу). */
const SheetFooterOffsetContext = createContext(0);

/**
 * Прокрутка форми в `Sheet fullHeight`: KeyboardAwareScrollView, у якого `bottomOffset`
 * враховує низ над клавіатурою — поле у фокусі не ховається під «Скасувати / Зберегти».
 */
export function SheetFormScroll({ bottomOffset = 0, ...props }: ComponentProps<typeof KeyboardAwareScrollView>) {
  const footerOffset = useContext(SheetFooterOffsetContext);
  return <KeyboardAwareScrollView {...props} bottomOffset={bottomOffset + footerOffset} />;
}
const FULL_HEIGHT = ["100%"];

/** Відкрита клавіатура (Android): низ форми тоді над нею і має бути компактним (QA-BUGS №31). */
function useKeyboardOpen() {
  const [open, setOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/**
 * Кнопки низу форми, що за адаптивом стоять стовпчиком («Зберегти» над «Скасувати»).
 * Поки на Android відкрита клавіатура, стають в один рядок («Скасувати | Зберегти»), інакше
 * на малому екрані над клавіатурою лишався один рядок форми (QA-BUGS №31).
 * Діти — у порядку стовпчика: перша — головна дія.
 */
export function SheetStackedActions({ children }: PropsWithChildren) {
  const compact = useKeyboardOpen() && STICKY_FOOTER;
  if (!compact) return <View style={styles.stacked}>{children}</View>;
  return (
    <View style={styles.inline}>
      {Children.map(children, (child) => (
        <View style={styles.inlineItem}>{child}</View>
      ))}
    </View>
  );
}

// Шторка всередині RN Modal (екран пошуку) інакше малюється під ним: кореневий
// шар шторок лежить нижче модалки. На iOS такі шторки виносимо в окреме вікно
// над усім (FullWindowOverlay); жестам там потрібен свій GestureHandlerRootView.
const SheetOverlayContext = createContext(false);

export function SheetOverlayProvider({ children }: PropsWithChildren) {
  return <SheetOverlayContext.Provider value>{children}</SheetOverlayContext.Provider>;
}

function OverlayContainer({ children }: PropsWithChildren) {
  return (
    <FullWindowOverlay>
      <GestureHandlerRootView style={styles.overlay}>
        {/* Вкладені шторки (вибір у формі) відкриваються в цьому ж вікні, а не в новому під ним. */}
        <SheetOverlayContext.Provider value={false}>
          <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
        </SheetOverlayContext.Provider>
      </GestureHandlerRootView>
    </FullWindowOverlay>
  );
}

export function Sheet({
  open,
  onClose,
  children,
  backgroundColor = cabinet.surface,
  header,
  footer,
  scrollable = false,
  fullHeight = false,
  preventDismiss = false,
  testID,
}: SheetProps) {
  const ref = useRef<BottomSheetModal>(null);
  const overModal = useContext(SheetOverlayContext) && Platform.OS === "ios";
  const insets = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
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
    // Клавіатура сама не ховається: лишалась поверх шторки (вибір, календар дати) — на iOS,
    // а на Android повністю закривала шторку варіантів Select (QA-BUGS №4).
    if (open) Keyboard.dismiss();
    // Закрив батько («Скасувати», ✕, після збереження) — швидко, кривою виходу.
    if (!open) ref.current?.dismiss(sheet.exit);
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
        // Тап по фону закриває пружиною sheet.spring (gorhom не дає свій конфіг для цього тапу).
        // Із незбереженими змінами — лише питаємо батька (onClose → «Скасувати зміни?»).
        pressBehavior={preventDismiss ? "none" : "close"}
        onPress={preventDismiss ? onClose : undefined}
        style={[props.style, styles.backdrop]}
        opacity={1}
      />
    ),
    [preventDismiss, onClose],
  );

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) =>
      footer ? (
        <BottomSheetFooter {...props}>
          {/* Над клавіатурою safe area знизу не потрібна: зсуваємо низ на неї назад (як contact-ui). */}
          <KeyboardStickyView enabled={fullHeight && STICKY_FOOTER} offset={{ closed: 0, opened: insets.bottom }}>
            <View
              style={[styles.footer, { backgroundColor, paddingBottom: insets.bottom + spacing.xl }]}
              onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
            >
              {footer}
            </View>
          </KeyboardStickyView>
        </BottomSheetFooter>
      ) : null,
    [footer, backgroundColor, insets.bottom, fullHeight],
  );

  const bottomPadding = footer ? footerHeight : insets.bottom + spacing.x3;
  const footerOffset = footer && fullHeight && STICKY_FOOTER ? Math.max(footerHeight - insets.bottom, 0) : 0;

  if (!mounted) return null;

  return (
    <BottomSheetModal
      key={session}
      ref={ref}
      enableDynamicSizing={!fullHeight}
      snapPoints={fullHeight ? FULL_HEIGHT : undefined}
      enableContentPanningGesture={!fullHeight}
      enablePanDownToClose={!preventDismiss}
      // Відкриття й свайп — пружина без відскоку, що підхоплює швидкість пальця (motion.ts).
      animationConfigs={sheet.spring}
      // Шторка поверх шторки (Select у формі) кладеться зверху, а нижня лишається.
      // За замовчуванням ("switch") gorhom згортає нижню — і разом з нею вкладену,
      // бо вкладена відрендерена всередині її вмісту.
      stackBehavior="push"
      containerComponent={overModal ? OverlayContainer : undefined}
      onDismiss={dismissFor(session)}
      // gorhom за замовчуванням ставить accessible: на iOS це робить шторку одним елементом,
      // і VoiceOver (та Maestro) не бачить полів і кнопок усередині.
      accessible={Platform.OS !== "ios"}
      topInset={insets.top}
      backdropComponent={renderBackdrop}
      footerComponent={footer ? renderFooter : undefined}
      backgroundStyle={[styles.background, { backgroundColor }]}
      handleIndicatorStyle={styles.handle}
    >
      {fullHeight ? (
        // Звичайний View, а не BottomSheetView: на iOS той перехоплює жест, і прокрутка форми
        // всередині (KeyboardAwareScrollView) не рухається — довгі форми не гортались.
        <View style={[styles.full, { paddingBottom: footer ? footerHeight : 0 }]} testID={testID}>
          {header}
          <SheetFooterOffsetContext.Provider value={footerOffset}>{children}</SheetFooterOffsetContext.Provider>
        </View>
      ) : scrollable ? (
        <>
          {header}
          <BottomSheetScrollView contentContainerStyle={{ paddingBottom: bottomPadding }} testID={testID}>
            {children}
          </BottomSheetScrollView>
        </>
      ) : (
        <BottomSheetView style={{ paddingBottom: bottomPadding }} testID={testID}>
          {header}
          {children}
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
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
  full: {
    flex: 1,
  },
  stacked: {
    gap: spacing.ml,
  },
  inline: {
    flexDirection: "row-reverse",
    gap: spacing.ml,
  },
  inlineItem: {
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: cabinet.lineNeutral,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.x3,
  },
});
