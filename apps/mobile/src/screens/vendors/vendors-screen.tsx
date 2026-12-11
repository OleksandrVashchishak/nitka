// «Мої підрядники» — крок 2.12. Еталон: couple-my-vendors-page.tsx на мобілці (≤767px):
// шапка «Підрядники» з «+», три лічильники, картки типів і підрядників, посилання на список
// типів. Понад веб (PLAN.md): «Подзвонити» / «Написати SMS» у меню, pull-to-refresh.
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useMemo, useRef, useState } from "react";
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { useEntryStagger } from "@/hooks/use-entry-stagger";
import { useListLayoutAnimation } from "@/hooks/use-list-layout-animation";
import { EmptyState } from "@/components/cabinet/empty-state";
import { QuickAddButton } from "@/components/cabinet/list-controls";
import { BackTitle } from "@/components/cabinet/page-header";
import { SwipeableRow } from "@/components/cabinet/swipeable-row";
import { vendorKeys } from "@/components/vendors/query-keys";
import { useVendorMutations } from "@/components/vendors/use-vendor-mutations";
import { VendorFormSheet } from "@/components/vendors/vendor-form-sheet";
import { VendorPlanSheet } from "@/components/vendors/vendor-plan-sheet";
import { VendorCard, VendorTypeRow } from "@/components/vendors/vendor-row";
import {
  dialNumber,
  emptyForm,
  formFromVendor,
  lockedSlugs,
  planDraft,
  saveBody,
  togglePlanSlug,
  validateForm,
  vendorRows,
  vendorStats,
  type VendorForm,
  type VendorListRow,
} from "@/components/vendors/vendors";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { getVendorPipeline, type ExternalVendor } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { brand, cabinet, fontScale, radii, spacing } from "@/theme";
import { duration, enterDown, stagger } from "@/theme/motion";
import { ActionSheet, type ActionSheetItem } from "@/ui/action-sheet";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";
import { AnimatedNumber } from "@/ui/animated-number";
import { ScreenSkeleton } from "@/ui/skeleton";

const emptyArt = require("../../../assets/images/empty-vendors.png");

const ART = { width: 280, height: 183 };
const STAT_HEIGHT = 97; // .cabinet-vendors-stat
const ROW_GAP = spacing.lg; // 4 було замало: картки зливались

export function VendorsScreen() {
  const query = useQuery({
    queryKey: vendorKeys.page,
    queryFn: getVendorPipeline,
  });
  const { save, savePlan, removeType, remove } = useVendorMutations();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<VendorForm>(() => emptyForm());
  const [planOpen, setPlanOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [menuTarget, setMenuTarget] = useState<ExternalVendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExternalVendor | null>(null);
  const [typeTarget, setTypeTarget] = useState<{ slug: string; title: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Stagger лише на першу появу списку (до 8 рядків).
  const animateRows = useEntryStagger(query);
  const reduceMotion = useReducedMotion();

  const manual = query.data?.manual ?? [];
  const plan = query.data?.plan ?? [];
  const locked = lockedSlugs(manual);
  const rows = useMemo(() => (query.data ? vendorRows(query.data) : []), [query.data]);
  // Додали чи видалили підрядника — рядки плавно з'їжджають на місця.
  const listRef = useRef<FlashListRef<(typeof rows)[number]>>(null);
  useListLayoutAnimation(
    useMemo(() => rows.map((row) => row.key), [rows]),
    listRef,
  );
  const stats = vendorStats(rows);
  const filled = rows.length > 0;

  function openAdd(category = "") {
    setForm(emptyForm(category));
    setFormOpen(true);
  }

  function openEdit(vendor: ExternalVendor) {
    setForm(formFromVendor(vendor));
    setFormOpen(true);
  }

  function openPlan() {
    setDraft(planDraft(plan, locked));
    setPlanOpen(true);
  }

  function onSave() {
    const error = validateForm(form);
    if (error) {
      haptics.error();
      toast.error(error);
      return;
    }
    save.mutate(
      { id: form.editingId, body: saveBody(form) },
      { onSuccess: () => setFormOpen(false) },
    );
  }

  function openUrl(url: string) {
    Linking.openURL(url).catch(() => haptics.error());
  }

  function menuItems(vendor: ExternalVendor): ActionSheetItem[] {
    const number = dialNumber(vendor);
    const contact: ActionSheetItem[] = number
      ? [
          {
            key: "call",
            label: "Подзвонити",
            onPress: () => openUrl(`tel:${number}`),
          },
          {
            key: "sms",
            label: "Написати SMS",
            onPress: () => openUrl(`sms:${number}`),
          },
          { kind: "divider", key: "divider" },
        ]
      : [];
    return [
      ...contact,
      {
        key: "edit",
        label: "Редагувати",
        icon: <EditIcon />,
        onPress: () => openEdit(vendor),
      },
      {
        key: "delete",
        label: "Видалити",
        icon: <TrashIcon />,
        danger: true,
        onPress: () => setDeleteTarget(vendor),
      },
    ];
  }

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  function renderRow({ item, index }: { item: VendorListRow; index: number }) {
    const card =
      item.kind === "empty" ? (
        <VendorTypeRow
          row={item}
          onAdd={() => openAdd(item.slug)}
          onRemove={() => setTypeTarget({ slug: item.slug, title: item.title })}
        />
      ) : (
        <SwipeableRow
          testID={`vendor-swipe-${item.vendor.id}`}
          rowBackground={cabinet.background}
          actions={[
            {
              key: "edit",
              label: "Редагувати",
              icon: <EditIcon />,
              tone: "neutral",
              onPress: () => openEdit(item.vendor),
            },
            {
              key: "delete",
              label: "Видалити",
              icon: <TrashIcon color={cabinet.surface} />,
              tone: "danger",
              onPress: () => setDeleteTarget(item.vendor),
            },
          ]}
        >
          <VendorCard row={item} onMenu={() => setMenuTarget(item.vendor)} />
        </SwipeableRow>
      );
    if (!animateRows.current || index >= stagger.max) return card;
    return (
      <Animated.View
        entering={enterDown(reduceMotion, duration.base, index * stagger.step)}
      >
        {card}
      </Animated.View>
    );
  }

  if (query.isPending) return <ScreenSkeleton label="Завантажуємо підрядників…" />;

  const header = (
    <View style={styles.titleRow}>
      <BackTitle
        title="Підрядники"
        end={
          filled ? (
            <QuickAddButton
              label="Додати підрядника"
              testID="vendor-quick-add"
              onPress={() => openAdd()}
            />
          ) : null
        }
      />
    </View>
  );
  // Назва з «+» закріплена над списком; підсумки гортаються разом із підрядниками.
  const statsRow = filled ? (
    <View style={styles.stats}>
      <Stat
        value={stats.total}
        label="Всього підрядників"
        testID="vendor-total"
      />
      <Stat
        value={stats.booked}
        label="Заброньовано"
        testID="vendor-booked"
      />
      <Stat
        value={stats.notBooked}
        label="Не заброньовано"
        testID="vendor-not-booked"
      />
    </View>
  ) : null;

  const empty = !query.data ? (
    <EmptyState
      title="Проблеми на сервері"
      description={query.error?.message}
      actions={
        <Button
          tone="ink"
          size="m"
          testID="vendor-retry"
          onPress={() => void query.refetch()}
        >
          Спробувати ще
        </Button>
      }
    />
  ) : (
    <EmptyState
      testID="vendor-empty"
      fill
      art={
        <Image
          source={emptyArt}
          style={ART}
          contentFit="contain"
          accessible={false}
        />
      }
      title="Внесіть своїх підрядників"
      description="Тримайте усі контакти, ціни, завдатки і процеси в одному місці, а також надсилайте розклад весільного дня та інші деталі весілля усім підрядникам одночасно звідси."
      actions={
        <Button
          tone="ink"
          size="m"
          fullWidth
          testID="vendor-empty-add"
          onPress={openPlan}
        >
          Додати підрядників
        </Button>
      }
    />
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={styles.safe}
      testID="screen-my-vendors"
    >
      <ScreenGlow />
      <View style={styles.fixedHeader}>{header}</View>
      {query.data && !filled ? (
        // FlashList не вміє розтягнути «порожньо» на весь екран — тут звичайний ScrollView
        <ScrollView
          contentContainerStyle={styles.emptyContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={brand.wine}
              colors={[brand.wine]}
            />
          }
          testID="vendor-list"
        >
          {empty}
        </ScrollView>
      ) : (
        <FlashList
          ref={listRef}
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={renderRow}
          ItemSeparatorComponent={RowGap}
          ListHeaderComponent={statsRow}
          ListEmptyComponent={empty}
          ListFooterComponent={
            filled ? (
              <Pressable
                accessibilityRole="button"
                testID="vendor-edit-plan"
                style={styles.editPlan}
                onPress={openPlan}
              >
                <Text
                  variant="linkS"
                  color={cabinet.link}
                  style={styles.underline}
                >
                  Змінити список типів підрядників
                </Text>
              </Pressable>
            ) : null
          }
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={brand.wine}
              colors={[brand.wine]}
            />
          }
          testID="vendor-list"
        />
      )}

      <VendorPlanSheet
        open={planOpen}
        draft={draft}
        locked={locked}
        saving={savePlan.isPending}
        onToggle={(slug) =>
          setDraft((prev) => togglePlanSlug(prev, slug, locked))
        }
        onClose={() => setPlanOpen(false)}
        onSave={() =>
          savePlan.mutate(planDraft(draft, locked), {
            onSuccess: () => setPlanOpen(false),
          })
        }
      />

      <VendorFormSheet
        open={formOpen}
        form={form}
        saving={save.isPending}
        onChange={setForm}
        onClose={() => setFormOpen(false)}
        onSave={onSave}
      />

      <ActionSheet
        open={menuTarget !== null}
        onClose={() => setMenuTarget(null)}
        title={menuTarget?.name}
        testID="vendor-actions"
        items={menuTarget ? menuItems(menuTarget) : []}
      />

      <ConfirmSheet
        open={deleteTarget !== null}
        title="Видалити підрядника"
        description={
          deleteTarget
            ? `Ви впевнені, що хочете видалити «${deleteTarget.name}»?`
            : "Ви впевнені, що хочете видалити цього підрядника?"
        }
        loading={remove.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget)
            remove.mutate(deleteTarget.id, {
              onSuccess: () => setDeleteTarget(null),
            });
        }}
      />
      <ConfirmSheet
        open={typeTarget !== null}
        title="Видалити тип підрядника"
        description={
          typeTarget
            ? `Ви впевнені, що хочете прибрати «${typeTarget.title}» зі списку?`
            : "Ви впевнені, що хочете прибрати цей тип зі списку?"
        }
        loading={removeType.isPending}
        onClose={() => setTypeTarget(null)}
        onConfirm={() => {
          if (typeTarget)
            removeType.mutate(typeTarget.slug, {
              onSuccess: () => setTypeTarget(null),
            });
        }}
      />
    </SafeAreaView>
  );
}

function Stat({
  value,
  label,
  testID,
}: {
  value: number;
  label: string;
  testID: string;
}) {
  return (
    <View style={styles.stat}>
      <AnimatedNumber variant="vendorStat" value={value} testID={testID} />
      {/* Три картки в ряд: довше слово з великим шрифтом рвалося б посередині. У вебі слово
          виходить за край картки, а RN ламає його по літерах — тож не більше рядка на слово,
          і шрифт трохи меншає, якщо слово не влазить. */}
      <Text
        variant="segmentS"
        color={cabinet.black}
        maxFontSizeMultiplier={fontScale.fixed}
        numberOfLines={label.split(" ").length}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </View>
  );
}

function RowGap() {
  return <View style={styles.rowGap} />;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  emptyContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x5,
  },
  fixedHeader: {
    paddingHorizontal: spacing.xl,
  },
  titleRow: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  stats: {
    flexDirection: "row",
    gap: spacing.xl,
    marginBottom: spacing.xl,
  },
  stat: {
    flex: 1,
    minHeight: STAT_HEIGHT,
    // Цифри в одну лінію: підпис буває в один і два рядки, тож не центруємо по висоті
    justifyContent: "flex-start",
    gap: spacing.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.cardShadow,
  },
  rowGap: {
    height: ROW_GAP,
  },
  editPlan: {
    alignSelf: "center",
    marginTop: spacing.xl,
    paddingVertical: spacing.lg,
  },
  underline: {
    textDecorationLine: "underline",
  },
});
