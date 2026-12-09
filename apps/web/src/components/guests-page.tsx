"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { PageLoader } from "@/components/ui-loader";
import { CabinetPageHeader } from "@/components/cabinet-page-header";
import { IconAddCircle, IconQuickAdd } from "@/components/cabinet-task-icons";
import { IconButton } from "@/components/ui/icon-button";
import { CabinetFilterGroup } from "@/components/cabinet-filter-group";
import { CabinetFiltersSheet } from "@/components/cabinet-filters-sheet";
import { CabinetMobileFiltersBar } from "@/components/cabinet-mobile-filters-bar";
import { useMenuOutsideClose } from "@/hooks/use-menu-outside-close";
import { usePagedVisible } from "@/hooks/use-paged-visible";
import { CabinetShowMore } from "@/components/cabinet-show-more";
import {
  CabinetSearch,
  CabinetSearchButton,
  CabinetSearchEmpty,
  CabinetSearchScreen,
} from "@/components/cabinet-search";
import { useListSearch } from "@/hooks/use-list-search";
import { matchesSearch } from "@/lib/list-search";
import {
  CabinetContextMenu,
  CabinetContextMenuDivider,
  CabinetContextMenuItem,
  CabinetContextMenuLabel,
} from "@/components/cabinet-context-menu";
import { IconBaby } from "@/components/icon-baby";
import { IconEdit } from "@/components/icon-edit";
import { IconMore } from "@/components/icon-more";
import { IconTrash } from "@/components/icon-trash";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { GuestsImportCsvModal } from "@/components/guests-import-csv-modal";
import { CabinetOverlay } from "@/components/ui/cabinet-overlay";
import {
  ResponsibleAvatar,
  ResponsibleAvatarDuo,
} from "@/components/responsible-avatar";
import { RequireAuth } from "@/components/require-auth";
import { CabinetEmptyState } from "@/components/cabinet-empty-state";
import { CabinetFormActions } from "@/components/cabinet-form-actions";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PhoneInput } from "@/components/ui/phone-input";
import { TextInput } from "@/components/ui/text-input";
import {
  createGuest,
  deleteGuest,
  getGuestList,
  importGuests,
  updateGuest,
  type Guest,
  type GuestListResponse,
  type GuestSide,
  type RsvpStatus,
} from "@/lib/guests-api";
import {
  buildGuestNotes,
  isChildGuest,
  isInvitedGuest,
  newPartyId,
  parseChildNeed,
  parseCompanions,
  parseInviteMethod,
  parsePartyId,
  partyHasChild,
  type ChildNeed,
  type GuestCompanion,
  type InviteMethod,
} from "@/lib/guest-party";
import { getMyWedding } from "@/lib/dashboard-api";
import { useAuthStore } from "@/lib/auth-store";
import { toast } from "@/lib/toast";
import { uaGuestsOfLabel } from "@/lib/ua-name-case";

import "@/styles/cabinet/cabinet.scss";
import "@/styles/cabinet/guests.scss";
import { useStaggerOnce } from "@/hooks/use-stagger-once";

type SideFilter = "all" | "BRIDE" | "GROOM";
type InviteFilter = "all" | "not_invited" | "invited";
type RsvpFilter = "all" | RsvpStatus;
type AgeFilter = "all" | "adult" | "child";
type SortMode = "recent" | "alpha" | "rsvp";

type CompanionDraft = GuestCompanion & { key: string; guestId?: string };

const SHOW_TEST_TOOLS = process.env.NODE_ENV === "development";

const RANDOM_FIRST_NAMES = [
  "Олена",
  "Андрій",
  "Марія",
  "Іван",
  "Софія",
  "Дмитро",
  "Анна",
  "Олександр",
  "Катерина",
  "Максим",
  "Юлія",
  "Тарас",
  "Наталія",
  "Богдан",
  "Ірина",
];
const RANDOM_LAST_NAMES = [
  "Коваленко",
  "Шевченко",
  "Бондаренко",
  "Ткаченко",
  "Мельник",
  "Кравченко",
  "Олійник",
  "Шевчук",
  "Поліщук",
  "Лисенко",
];
const RANDOM_SIDES: GuestSide[] = ["BRIDE", "GROOM", "BOTH"];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function makeRandomGuests(count: number) {
  return Array.from({ length: count }, () => ({
    name: `${pickRandom(RANDOM_FIRST_NAMES)} ${pickRandom(RANDOM_LAST_NAMES)}`,
    side: pickRandom(RANDOM_SIDES),
    phone: `+380${String(50 + Math.floor(Math.random() * 50)).padStart(2, "0")}${String(
      Math.floor(Math.random() * 10_000_000),
    ).padStart(7, "0")}`,
  }));
}

const INVITE_METHODS: Array<{ id: InviteMethod; label: string }> = [
  { id: "phone", label: "Телефоном" },
  { id: "telegram", label: "Telegram" },
  { id: "messenger", label: "Messenger" },
  { id: "viber", label: "Viber" },
  { id: "email", label: "Email" },
  { id: "meet", label: "При зустрічі" },
  { id: "other", label: "Інше" },
];

const CHILD_NEED_OPTIONS: Array<{ id: ChildNeed; label: string }> = [
  { id: "kids_table", label: "За дитячий стіл" },
  { id: "high_chair", label: "Дитяче крісло потрібне" },
  { id: "with_parents", label: "З батьками в дорослому кріслі" },
];

const RSVP_UI: Record<
  RsvpStatus,
  { label: string; tone: "yes" | "no" | "maybe" | "pending" }
> = {
  YES: { label: "Прийде", tone: "yes" },
  NO: { label: "Відмова", tone: "no" },
  MAYBE: { label: "Можливо прийде", tone: "maybe" },
  PENDING: { label: "Ще не відповіли", tone: "pending" },
};

function isInvited(guest: Guest) {
  return isInvitedGuest(guest);
}

function newCompanionKey() {
  return `c-${Math.random().toString(36).slice(2, 9)}`;
}

function emptyCompanion(): CompanionDraft {
  return {
    key: newCompanionKey(),
    name: "",
    isChild: false,
    childNeed: null,
    rsvpStatus: "PENDING",
  };
}

function contactLabel(method: InviteMethod) {
  if (method === "telegram") return "Номер телефону або Telegram нікнейм";
  if (method === "email") return "Email";
  if (method === "meet" || method === "other") return "Контакт (за бажанням)";
  return "Номер телефону";
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

function GuestsInner() {
  const staggerRef = useStaggerOnce();
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState<GuestListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [partnerInitials, setPartnerInitials] = useState("П");
  const [ownerName, setOwnerName] = useState("Наречена");
  const [partnerName, setPartnerName] = useState("Наречений");

  const [sideFilter, setSideFilter] = useState<SideFilter>("all");
  const [inviteFilter, setInviteFilter] = useState<InviteFilter>("all");
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>("all");
  const [ageFilter, setAgeFilter] = useState<AgeFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftSide, setDraftSide] = useState<SideFilter>("all");
  const [draftInvite, setDraftInvite] = useState<InviteFilter>("all");
  const [draftRsvp, setDraftRsvp] = useState<RsvpFilter>("all");
  const [draftAge, setDraftAge] = useState<AgeFilter>("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [companions, setCompanions] = useState<CompanionDraft[]>([]);
  const [side, setSide] = useState<GuestSide | "">("");
  const [method, setMethod] = useState<InviteMethod>("phone");
  const [phone, setPhone] = useState("");
  const [inviteStatus, setInviteStatus] = useState<"not_invited" | "invited">(
    "not_invited",
  );
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>("PENDING");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const search = useListSearch();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await getGuestList());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Помилка завантаження");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    void getMyWedding()
      .then((wedding) => {
        const oneRaw =
          wedding?.partnerOneName?.trim() || user?.name?.trim() || "";
        const twoRaw = wedding?.partnerTwoName?.trim() || "";
        const one = oneRaw.charAt(0).toUpperCase() || "П";
        const two = twoRaw.charAt(0).toUpperCase();
        setPartnerInitials(two ? `${one}&${two}` : one);
        setOwnerName(firstName(oneRaw) || "Наречена");
        setPartnerName(firstName(twoRaw) || "Наречений");
      })
      .catch(() => undefined);
  }, [user?.name]);

  useEffect(() => {
    if (!filtersOpen) return;
    setDraftSide(sideFilter);
    setDraftInvite(inviteFilter);
    setDraftRsvp(rsvpFilter);
    setDraftAge(ageFilter);
    // Sync draft only when opening the sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersOpen]);

  useMenuOutsideClose(Boolean(menuOpenId), () => setMenuOpenId(null));

  const guests = data?.guests ?? [];

  const counts = useMemo(() => {
    const sideCounts = {
      all: guests.length,
      BRIDE: guests.filter((g) => g.side === "BRIDE").length,
      GROOM: guests.filter((g) => g.side === "GROOM").length,
    };
    const invite = {
      all: guests.length,
      not_invited: guests.filter((g) => !isInvited(g)).length,
      invited: guests.filter((g) => isInvited(g)).length,
    };
    const rsvp = {
      all: guests.length,
      YES: guests.filter((g) => g.rsvpStatus === "YES").length,
      NO: guests.filter((g) => g.rsvpStatus === "NO").length,
      MAYBE: guests.filter((g) => g.rsvpStatus === "MAYBE").length,
      PENDING: guests.filter((g) => g.rsvpStatus === "PENDING").length,
    };
    const age = {
      all: guests.length,
      adult: guests.filter((g) => !partyHasChild(g)).length,
      child: guests.filter((g) => partyHasChild(g)).length,
    };
    return { side: sideCounts, invite, rsvp, age };
  }, [guests]);

  const sortGuests = useCallback(
    (list: Guest[]) =>
      list.sort((a, b) => {
        if (sortMode === "alpha") return a.name.localeCompare(b.name, "uk");
        if (sortMode === "rsvp") {
          const order: Record<RsvpStatus, number> = {
            YES: 0,
            MAYBE: 1,
            PENDING: 2,
            NO: 3,
          };
          const diff = order[a.rsvpStatus] - order[b.rsvpStatus];
          if (diff !== 0) return diff;
        }
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [sortMode],
  );

  // Десктоп: пошук разом з фільтрами («І») і сортуванням.
  const filtered = useMemo(() => {
    const list = guests.filter((guest) => {
      if (!mobileSearchOpen && !matchesSearch(guest.name, search.term)) {
        return false;
      }
      if (sideFilter !== "all" && guest.side !== sideFilter) return false;
      if (inviteFilter === "invited" && !isInvited(guest)) return false;
      if (inviteFilter === "not_invited" && isInvited(guest)) return false;
      if (rsvpFilter !== "all" && guest.rsvpStatus !== rsvpFilter) return false;
      if (ageFilter === "child" && !partyHasChild(guest)) return false;
      if (ageFilter === "adult" && partyHasChild(guest)) return false;
      return true;
    });
    return sortGuests(list);
  }, [
    guests,
    sideFilter,
    inviteFilter,
    rsvpFilter,
    ageFilter,
    sortGuests,
    search.term,
    mobileSearchOpen,
  ]);

  // Мобільний: пошук по всьому списку, без фільтрів.
  const mobileResults = useMemo(
    () =>
      mobileSearchOpen && search.term
        ? sortGuests(guests.filter((g) => matchesSearch(g.name, search.term)))
        : [],
    [guests, sortGuests, search.term, mobileSearchOpen],
  );

  const { visible, hasMore, showMore } = usePagedVisible(filtered, {
    resetDeps: [
      sideFilter,
      inviteFilter,
      rsvpFilter,
      ageFilter,
      sortMode,
      search.term,
    ],
  });
  const mobilePaged = usePagedVisible(mobileResults, {
    resetDeps: [sortMode, search.term],
  });

  const activeFilterCount = [
    sideFilter !== "all",
    inviteFilter !== "all",
    rsvpFilter !== "all",
    ageFilter !== "all",
  ].filter(Boolean).length;
  const filtersActive = activeFilterCount > 0;

  function closeMobileSearch() {
    search.clear();
    setMobileSearchOpen(false);
  }

  function applyDraftFilters() {
    setSideFilter(draftSide);
    setInviteFilter(draftInvite);
    setRsvpFilter(draftRsvp);
    setAgeFilter(draftAge);
    setFiltersOpen(false);
  }

  function resetDraftFilters() {
    setDraftSide("all");
    setDraftInvite("all");
    setDraftRsvp("all");
    setDraftAge("all");
  }

  function resetDrawer() {
    setEditingId(null);
    setName("");
    setCompanions([]);
    setSide("");
    setMethod("phone");
    setPhone("");
    setInviteStatus("not_invited");
    setRsvpStatus("PENDING");
  }

  function closeDrawer() {
    setDrawerOpen(false);
    window.setTimeout(() => resetDrawer(), 320);
  }

  function updateCompanion(
    key: string,
    patch: Partial<Omit<CompanionDraft, "key">>,
  ) {
    setCompanions((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, ...patch };
        if (patch.isChild === false) next.childNeed = null;
        if (patch.isChild === true && !next.childNeed) {
          next.childNeed = "kids_table";
        }
        return next;
      }),
    );
  }

  function removeCompanion(key: string) {
    setCompanions((prev) => prev.filter((row) => row.key !== key));
  }

  function addCompanion() {
    setCompanions((prev) => [...prev, emptyCompanion()]);
  }

  function openCreate() {
    resetDrawer();
    setDrawerOpen(true);
  }

  function openEdit(clicked: Guest) {
    // Список йде від найновіших, тож у групі беремо порядок створення: перший — головний.
    const partyId = parsePartyId(clicked.notes);
    const members = partyId
      ? guests
          .filter((g) => parsePartyId(g.notes) === partyId)
          .reverse()
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      : [clicked];
    const guest = members[0] ?? clicked;
    setEditingId(guest.id);
    setName(guest.name);
    const linked: CompanionDraft[] = partyId
      ? members
          .filter((g) => g.id !== guest.id)
          .map((g) => ({
            key: newCompanionKey(),
            guestId: g.id,
            name: g.name,
            isChild: isChildGuest(g.notes),
            childNeed: isChildGuest(g.notes) ? parseChildNeed(g.notes) : null,
            rsvpStatus: g.rsvpStatus,
          }))
      : [];
    const parsed = parseCompanions(guest.notes, guest);
    setCompanions([
      ...linked,
      ...parsed.map((row) => ({ ...row, key: newCompanionKey() })),
    ]);
    setSide(guest.side === "OTHER" ? "BOTH" : (guest.side ?? ""));
    setMethod(parseInviteMethod(guest.notes));
    setPhone(guest.phone ?? "");
    setInviteStatus(isInvited(guest) ? "invited" : "not_invited");
    setRsvpStatus(guest.rsvpStatus);
    setMenuOpenId(null);
    setDrawerOpen(true);
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    const nextName = name.trim();
    if (nextName.length < 2) {
      toast.error("Вкажи ім?я гостя");
      return;
    }
    // Кожен +1 зберігається як окремий гість, а не як супутник основного.
    // Новий +1 без імені — порожній рядок: не зберігаємо його й не блокуємо збереження.
    const extraGuests = companions
      .filter((c) => c.guestId || c.name.trim().length > 0)
      .map((c) => ({ ...c, name: c.name.trim() }));
    if (extraGuests.some((c) => c.name.length < 2)) {
      toast.error("Вкажи ім?я для кожного +1");
      return;
    }
    setBusy(true);
    try {
      const invited = inviteStatus === "invited";
      const guestSide = (side || "BOTH") as GuestSide;
      const current = editingId
        ? guests.find((g) => g.id === editingId)
        : undefined;
      const existingPartyId = current ? parsePartyId(current.notes) : null;
      const partyId =
        existingPartyId ?? (extraGuests.length > 0 ? newPartyId() : null);
      const currentChild = current ? isChildGuest(current.notes) : false;
      const payload = {
        name: nextName,
        side: guestSide,
        phone: phone.trim() || undefined,
        plusOne: false,
        plusOneName: undefined,
        plusOneAttending: null,
        rsvpStatus,
        notes:
          buildGuestNotes({
            child: currentChild,
            childNeed: currentChild && current ? parseChildNeed(current.notes) : null,
            invited,
            method,
            companions: [],
            partyId,
          }) ?? undefined,
      };
      const extraPayloads = extraGuests.map((c) => ({
        guestId: c.guestId,
        body: {
          name: c.name,
          side: guestSide,
          plusOne: false,
          plusOneAttending: null,
          rsvpStatus: c.rsvpStatus,
          notes:
            buildGuestNotes({
              child: c.isChild,
              childNeed: c.isChild ? c.childNeed : null,
              invited,
              method,
              companions: [],
              partyId,
            }) ?? undefined,
        },
      }));

      const updated = editingId
        ? await updateGuest(editingId, payload)
        : null;
      const created: Guest[] = [];
      const touched = new Map<string, Guest>();
      if (!editingId) created.push(await createGuest(payload));
      for (const extra of extraPayloads) {
        if (extra.guestId) {
          const saved = await updateGuest(extra.guestId, extra.body);
          touched.set(saved.id, saved);
        } else {
          created.push(await createGuest(extra.body));
        }
      }
      // Прибрані з форми +1 лишаються гостями, але відв'язуються від групи.
      if (existingPartyId) {
        const keptIds = new Set(extraGuests.map((c) => c.guestId));
        const dropped = guests.filter(
          (g) =>
            g.id !== editingId &&
            parsePartyId(g.notes) === existingPartyId &&
            !keptIds.has(g.id),
        );
        for (const g of dropped) {
          const saved = await updateGuest(g.id, {
            name: g.name,
            notes:
              buildGuestNotes({
                child: isChildGuest(g.notes),
                childNeed: parseChildNeed(g.notes),
                invited: isInvited(g),
                method: parseInviteMethod(g.notes),
                companions: [],
              }) ?? undefined,
          });
          touched.set(saved.id, saved);
        }
      }
      if (updated) touched.set(updated.id, updated);
      const countOf = (status: RsvpStatus) =>
        created.filter((g) => g.rsvpStatus === status).length;
      setData((prev) =>
        prev
          ? {
              ...prev,
              guests: [
                ...created.slice().reverse(),
                ...prev.guests.map((g) => touched.get(g.id) ?? g),
              ],
              stats: {
                ...prev.stats,
                total: prev.stats.total + created.length,
                yes: prev.stats.yes + countOf("YES"),
                no: prev.stats.no + countOf("NO"),
                maybe: prev.stats.maybe + countOf("MAYBE"),
                pending: prev.stats.pending + countOf("PENDING"),
                headcount: prev.stats.headcount + countOf("YES"),
              },
            }
          : prev,
      );
      const savedNames = [nextName, ...extraGuests.map((c) => c.name)].join(
        ", ",
      );
      toast.success(editingId ? "Оновлено" : "Додано", savedNames);
      setDrawerOpen(false);
      resetDrawer();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : editingId
            ? "Не оновлено"
            : "Не додано",
      );
    } finally {
      setBusy(false);
    }
  }

  function requestDelete(guest: Guest) {
    setMenuOpenId(null);
    setDeleteTarget(guest);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGuest(deleteTarget.id);
      setData((prev) =>
        prev
          ? {
              ...prev,
              guests: prev.guests.filter((g) => g.id !== deleteTarget.id),
              stats: {
                ...prev.stats,
                total: Math.max(0, prev.stats.total - 1),
              },
            }
          : prev,
      );
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не видалено");
    } finally {
      setDeleting(false);
    }
  }

  async function onSetSide(guest: Guest, nextSide: GuestSide) {
    if (guest.side === nextSide) {
      setMenuOpenId(null);
      return;
    }
    setBusy(true);
    try {
      // Сторона міняється для всієї родини (партія: гість, його +1 і діти).
      const partyId = parsePartyId(guest.notes);
      const members = partyId
        ? guests.filter((g) => parsePartyId(g.notes) === partyId)
        : [];
      const targets = members.some((g) => g.id === guest.id) ? members : [guest];
      const updated = await Promise.all(
        targets.map((g) => updateGuest(g.id, { name: g.name, side: nextSide })),
      );
      const byId = new Map(updated.map((g) => [g.id, g]));
      setData((prev) =>
        prev
          ? {
              ...prev,
              guests: prev.guests.map((g) => byId.get(g.id) ?? g),
            }
          : prev,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не оновлено");
    } finally {
      setBusy(false);
      setMenuOpenId(null);
    }
  }

  async function onImportCsv(file: File): Promise<boolean> {
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const rows = lines
      .slice(1)
      .map((line) => {
        const [guestName, phoneValue, sideValue] = line.split(/[,;]/);
        if (!guestName?.trim()) return null;
        const sideRaw = sideValue?.trim().toUpperCase();
        const nextSide: GuestSide =
          sideRaw === "BRIDE" || sideRaw === "GROOM" || sideRaw === "BOTH"
            ? sideRaw
            : "BOTH";
        return {
          name: guestName.trim(),
          phone: phoneValue?.trim() || undefined,
          side: nextSide,
        };
      })
      .filter(Boolean) as Array<{
      name: string;
      phone?: string;
      side: GuestSide;
    }>;

    if (rows.length === 0) {
      toast.error("У CSV немає рядків з іменами");
      return false;
    }

    setBusy(true);
    try {
      await importGuests(rows);
      await load();
      toast.success("Імпортовано", `${rows.length} гостей`);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Імпорт не вдався");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onAddRandomGuests() {
    setBusy(true);
    try {
      const rows = makeRandomGuests(10);
      await importGuests(rows);
      await load();
      toast.success("Тест", "Додано 10 гостей");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Не вдалося додати тестових гостей",
      );
    } finally {
      setBusy(false);
    }
  }

  function renderGuestRow(guest: Guest) {
    const ui = RSVP_UI[guest.rsvpStatus];
    return (
      <li
        key={guest.id}
        className={`cabinet-guest-row${
          guest.rsvpStatus === "YES" ? " is-yes" : ""
        }`}
      >
        <div className="cabinet-guest-main">
          <p className="cabinet-guest-name">
            <span className="cabinet-guest-name-text">
              {guest.name}
            </span>
            {partyHasChild(guest) ? (
              <span
                className="cabinet-guest-child"
                title="Є дитина в партії"
                aria-label="Є дитина в партії"
              >
                <IconBaby />
              </span>
            ) : null}
          </p>
        </div>
        <div className="cabinet-guest-meta">
          {isInvited(guest) ? (
            <span
              className={`cabinet-guest-status is-${ui.tone}`}
            >
              <StatusIcon tone={ui.tone} />
              {ui.label}
            </span>
          ) : null}
          {guest.side === "BOTH" ? (
            <ResponsibleAvatarDuo
              ownerName={ownerName}
              partnerName={partnerName}
              title="Обоє"
              aria-hidden
            />
          ) : (
            <ResponsibleAvatar
              name={
                guest.side === "GROOM"
                  ? partnerName
                  : ownerName
              }
              tone={
                guest.side === "GROOM" ? "partner" : "owner"
              }
            />
          )}
          <div className="cabinet-ctx-menu-wrap">
            <IconButton
              variant="ghost"
              aria-label="Меню гостя"
              aria-expanded={menuOpenId === guest.id}
              icon={<IconMore />}
              onClick={() =>
                setMenuOpenId((id) =>
                  id === guest.id ? null : guest.id,
                )
              }
            />
            {menuOpenId === guest.id ? (
              <CabinetContextMenu>
                <CabinetContextMenuItem
                  icon={<IconEdit />}
                  disabled={busy}
                  onClick={() => openEdit(guest)}
                >
                  Редагувати
                </CabinetContextMenuItem>
                <CabinetContextMenuItem
                  icon={<IconTrash />}
                  danger
                  disabled={busy}
                  onClick={() => requestDelete(guest)}
                >
                  Видалити
                </CabinetContextMenuItem>

                <CabinetContextMenuDivider />
                <CabinetContextMenuLabel>
                  З чиєї сторони
                </CabinetContextMenuLabel>

                <CabinetContextMenuItem
                  icon={
                    <ResponsibleAvatar
                      name={ownerName}
                      tone="owner"
                    />
                  }
                  active={guest.side === "BRIDE"}
                  disabled={busy}
                  onClick={() => void onSetSide(guest, "BRIDE")}
                >
                  {ownerName}
                </CabinetContextMenuItem>
                <CabinetContextMenuItem
                  icon={
                    <ResponsibleAvatar
                      name={partnerName}
                      tone="partner"
                    />
                  }
                  active={guest.side === "GROOM"}
                  disabled={busy}
                  onClick={() => void onSetSide(guest, "GROOM")}
                >
                  {partnerName}
                </CabinetContextMenuItem>
                <CabinetContextMenuItem
                  icon={
                    <span
                      className="cabinet-ctx-menu-avatars"
                      aria-hidden
                    >
                      <ResponsibleAvatar
                        name={partnerName}
                        tone="partner"
                      />
                      <ResponsibleAvatar
                        name={ownerName}
                        tone="owner"
                      />
                    </span>
                  }
                  active={guest.side === "BOTH"}
                  disabled={busy}
                  onClick={() => void onSetSide(guest, "BOTH")}
                >
                  Обоє
                </CabinetContextMenuItem>
              </CabinetContextMenu>
            ) : null}
          </div>
        </div>
      </li>
    );
  }

  if (loading) {
    return <PageLoader label="Завантажуємо гостей…" />;
  }

  if (!data) {
    return (
      <div className="cabinet-tasks-page">
        <CabinetPageHeader title="Гості" />
        <div className="cabinet-panel" style={{ marginTop: 24 }}>
          <p style={{ margin: 0, color: "#666" }}>
            Спочатку збережи дату весілля в огляді — тоді відкриється список гостей.
          </p>
          <Link href="/dashboard" className="cabinet-panel-link">
            До огляду
          </Link>
        </div>
        {error ? <p className="cabinet-tasks-error">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="cabinet-tasks-page">
      <CabinetPageHeader
        title={
          <>
            Гості
            {guests.length > 0 ? (
              <span className="cabinet-guests-title-count">
                {" "}
                ({filtered.length})
              </span>
            ) : null}
          </>
        }
        initials={partnerInitials}
        actions={
          guests.length > 0 ? (
            <>
              <CabinetSearchButton
                className="cabinet-search-button--mobile"
                label="Пошук гостей"
                onClick={() => {
                  search.clear();
                  setMobileSearchOpen(true);
                }}
              />
              <IconButton
                variant="quick-add"
                aria-label="Додати гостя"
                icon={<IconQuickAdd />}
                onClick={openCreate}
              />
            </>
          ) : null
        }
      />

      {error ? <p className="cabinet-tasks-error">{error}</p> : null}

      {guests.length === 0 ? (
        <CabinetEmptyState
          className="cabinet-guests-empty"
          art={{
            src: "/cabinet/empty/guests.svg",
            width: 310,
            height: 202,
            className: "cabinet-guests-empty-art",
          }}
          title="Внесіть своїх перших гостей"
          description={
            <>
              <p className="cabinet-guests-empty-lead">
                Єдиний список гостей для вас обох. Всі контакти, статуси
                <br />
                запрошень, деталі щодо гостей - в одному місці.
              </p>
              <p className="cabinet-guests-empty-hint">
                Додайте гостей вручну або імпортуйте список із CSV файлу
              </p>
            </>
          }
          actions={
            <>
              <Button
                type="button"
                tone="ink"
                size="m"
                className="cabinet-empty-cta"
                onClick={openCreate}
              >
                + Додати гостей
              </Button>
              <Button
                type="button"
                tone="ghost"
                size="m"
                className="cabinet-guests-import-btn"
                onClick={() => setImportOpen(true)}
                disabled={busy}
              >
                Імпорт CSV
              </Button>
              {SHOW_TEST_TOOLS ? (
                <Button
                  type="button"
                  tone="ghost"
                  size="m"
                  className="cabinet-guests-import-btn"
                  onClick={() => void onAddRandomGuests()}
                  disabled={busy}
                >
                  10 рандомних гостей
                </Button>
              ) : null}
            </>
          }
        />
      ) : (
        <>
          <CabinetMobileFiltersBar
            onOpenFilters={() => setFiltersOpen(true)}
            filtersActive={filtersActive}
            activeFilterCount={activeFilterCount}
            sortValue={sortMode}
            onSortChange={(value) => setSortMode(value as SortMode)}
            sortOptions={[
              { value: "recent", label: "Недавно додані" },
              { value: "alpha", label: "За алфавітом" },
              { value: "rsvp", label: "За відповіддю" },
            ]}
          />

          <div className="cabinet-tasks-layout">
            <aside className="cabinet-tasks-filters">
              <CabinetFilterGroup
                title="Чиї гості"
                items={[
                  { id: "all", label: "Всі", count: counts.side.all },
                  {
                    id: "BRIDE",
                    label: uaGuestsOfLabel(ownerName, "нареченої"),
                    count: counts.side.BRIDE,
                  },
                  {
                    id: "GROOM",
                    label: uaGuestsOfLabel(partnerName, "нареченого"),
                    count: counts.side.GROOM,
                  },

                ]}
                active={sideFilter}
                onChange={(id) => setSideFilter(id as SideFilter)}
              />
              <CabinetFilterGroup
                title="Статус запрошення"
                items={[
                  { id: "all", label: "Всі", count: counts.invite.all },
                  {
                    id: "not_invited",
                    label: "Не запрошені",
                    count: counts.invite.not_invited,
                  },
                  {
                    id: "invited",
                    label: "Запрошені",
                    count: counts.invite.invited,
                  },
                ]}
                active={inviteFilter}
                onChange={(id) => setInviteFilter(id as InviteFilter)}
              />
              <CabinetFilterGroup
                title="Результат запрошення"
                items={[
                  { id: "all", label: "Всі", count: counts.rsvp.all },
                  { id: "YES", label: "Прийдуть", count: counts.rsvp.YES },
                  { id: "NO", label: "Відмовили", count: counts.rsvp.NO },
                  {
                    id: "MAYBE",
                    label: "Можливо прийдуть",
                    count: counts.rsvp.MAYBE,
                  },
                  {
                    id: "PENDING",
                    label: "Ще не відповіли",
                    count: counts.rsvp.PENDING,
                  },
                ]}
                active={rsvpFilter}
                onChange={(id) => setRsvpFilter(id as RsvpFilter)}
              />
              <CabinetFilterGroup
                title="Вік"
                items={[
                  { id: "all", label: "Всі", count: counts.age.all },
                  { id: "adult", label: "Дорослі", count: counts.age.adult },
                  { id: "child", label: "Діти", count: counts.age.child },
                ]}
                active={ageFilter}
                onChange={(id) => setAgeFilter(id as AgeFilter)}
              />
            </aside>

            <section className="cabinet-guest-list-panel">
              <div className="cabinet-tasks-list-head">
                <h2>
                  Список гостей{" "}
                  <span className="cabinet-guests-count">
                    ({filtered.length})
                  </span>
                </h2>
                <div className="cabinet-tasks-list-actions">
                  <CabinetSearch
                    value={search.query}
                    onChange={search.setQuery}
                    open={searchOpen}
                    onOpenChange={setSearchOpen}
                    placeholder="Пошук гостей"
                  />
                  {SHOW_TEST_TOOLS && !searchOpen ? (
                    <Button
                      type="button"
                      tone="ghost"
                      size="m"
                      className="cabinet-guests-import-btn"
                      onClick={() => void onAddRandomGuests()}
                      disabled={busy}
                    >
                      10 рандомних гостей
                    </Button>
                  ) : null}
                  <Select
                    className="cabinet-tasks-sort"
                    size="m"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    aria-label="Сортування"
                  >
                    <option value="recent">Недавно додані</option>
                    <option value="alpha">За алфавітом</option>
                    <option value="rsvp">За відповіддю</option>
                  </Select>
                  <Button
                    type="button"
                    tone="ink"
                    size="s"
                    className={`cabinet-tasks-add-btn${
                      searchOpen ? " cabinet-tasks-add-btn--icon" : ""
                    }`}
                    aria-label={searchOpen ? "Додати гостей" : undefined}
                    onClick={openCreate}
                  >
                    <IconAddCircle />
                    {searchOpen ? null : "Додати гостей"}
                  </Button>
                  <Button
                    type="button"
                    tone="ghost"
                    size="m"
                    className={`cabinet-guests-import-btn${
                      searchOpen ? " cabinet-guests-import-btn--short" : ""
                    }`}
                    aria-label={searchOpen ? "Імпорт CSV" : undefined}
                    onClick={() => setImportOpen(true)}
                    disabled={busy}
                  >
                    {searchOpen ? "CSV" : "Імпорт CSV"}
                  </Button>
                </div>
              </div>

              {visible.length === 0 && search.term ? (
                <CabinetSearchEmpty
                  query={search.query}
                  onClear={search.clear}
                  filtersActive={filtersActive}
                />
              ) : visible.length === 0 ? (
                <CabinetEmptyState
                  variant="soft"
                  description="Немає гостей у цьому фільтрі."
                />
              ) : (
                <ul ref={staggerRef} className="cabinet-guests-list">
                  {visible.map(renderGuestRow)}
                </ul>
              )}

              <CabinetShowMore hasMore={hasMore} onShowMore={showMore} />
            </section>
          </div>
        </>
      )}

      <CabinetSearchScreen
        open={mobileSearchOpen}
        value={search.query}
        onChange={search.setQuery}
        onClose={closeMobileSearch}
        placeholder="Пошук гостей"
      >
        {search.term ? (
          mobileResults.length === 0 ? (
            <CabinetSearchEmpty
              variant="screen"
              itemsLabel="гостей"
              query={search.query}
              onClear={search.clear}
            />
          ) : (
            <>
              <ul ref={staggerRef} className="cabinet-guests-list">
                {mobilePaged.visible.map(renderGuestRow)}
              </ul>
              <CabinetShowMore
                hasMore={mobilePaged.hasMore}
                onShowMore={mobilePaged.showMore}
              />
            </>
          )
        ) : null}
      </CabinetSearchScreen>

      <CabinetFiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        onApply={applyDraftFilters}
        onReset={resetDraftFilters}
      >
        <CabinetFilterGroup
          title="Чиї гості"
          items={[
            { id: "all", label: "Всі", count: counts.side.all },
            {
              id: "BRIDE",
              label: uaGuestsOfLabel(ownerName, "нареченої"),
              count: counts.side.BRIDE,
            },
            {
              id: "GROOM",
              label: uaGuestsOfLabel(partnerName, "нареченого"),
              count: counts.side.GROOM,
            },
          ]}
          active={draftSide}
          onChange={(id) => setDraftSide(id as SideFilter)}
        />
        <CabinetFilterGroup
          title="Статус запрошення"
          items={[
            { id: "all", label: "Всі", count: counts.invite.all },
            {
              id: "not_invited",
              label: "Не запрошені",
              count: counts.invite.not_invited,
            },
            {
              id: "invited",
              label: "Запрошені",
              count: counts.invite.invited,
            },
          ]}
          active={draftInvite}
          onChange={(id) => setDraftInvite(id as InviteFilter)}
        />
        <CabinetFilterGroup
          title="Результат запрошення"
          items={[
            { id: "all", label: "Всі", count: counts.rsvp.all },
            { id: "YES", label: "Прийдуть", count: counts.rsvp.YES },
            { id: "NO", label: "Відмовили", count: counts.rsvp.NO },
            {
              id: "MAYBE",
              label: "Можливо прийдуть",
              count: counts.rsvp.MAYBE,
            },
            {
              id: "PENDING",
              label: "Ще не відповіли",
              count: counts.rsvp.PENDING,
            },
          ]}
          active={draftRsvp}
          onChange={(id) => setDraftRsvp(id as RsvpFilter)}
        />
        <CabinetFilterGroup
          title="Вік"
          items={[
            { id: "all", label: "Всі", count: counts.age.all },
            { id: "adult", label: "Дорослі", count: counts.age.adult },
            { id: "child", label: "Діти", count: counts.age.child },
          ]}
          active={draftAge}
          onChange={(id) => setDraftAge(id as AgeFilter)}
        />
      </CabinetFiltersSheet>

      <CabinetOverlay
        open={drawerOpen}
        onClose={closeDrawer}
        title={editingId ? "Редагувати гостя" : "Додати гостя"}
        variant="drawer"
        width={710}
        panelClassName="cabinet-guests-drawer"
        asForm
        onSubmit={onSave}
        footer={
          <CabinetFormActions
            onCancel={closeDrawer}
            saveTone="black"
            saveDisabled={busy || name.trim().length < 2}
            saveLoading={busy}
            saveLoadingText="…"
          />
        }
      >
              <div className="cabinet-guests-party">
                <TextInput
                  label="Ім'я і прізвище"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Наприклад: Ліля Василенко"
                  required
                />

                {companions.map((row, index) => (
                  <div key={row.key} className="cabinet-guests-party-row">
                    <div className="cabinet-guests-plus-line">
                      <TextInput
                        label="Ім'я і прізвище"
                        value={row.name}
                        onChange={(e) =>
                          updateCompanion(row.key, { name: e.target.value })
                        }
                        placeholder="Ім'я"
                        aria-label={`Ім'я +1 ${index + 1}`}
                      />
                      <div
                        className="cabinet-guests-age-toggle"
                        role="group"
                        aria-label={`Вік +1 ${index + 1}`}
                      >
                        <button
                          type="button"
                          className={!row.isChild ? "is-active" : undefined}
                          onClick={() =>
                            updateCompanion(row.key, { isChild: false })
                          }
                        >
                          Дорослий
                        </button>
                        <button
                          type="button"
                          className={row.isChild ? "is-active" : undefined}
                          onClick={() =>
                            updateCompanion(row.key, { isChild: true })
                          }
                        >
                          Дитина
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cabinet-guests-plus-remove"
                        aria-label="Видалити +1"
                        onClick={() => removeCompanion(row.key)}
                      >
                        <IconTrash size={18} />
                      </button>
                    </div>
                    {row.isChild ? (
                      <>
                        <div
                          className="cabinet-guests-child-needs"
                          role="group"
                          aria-label="Потрібне для дитини"
                        >
                          {CHILD_NEED_OPTIONS.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className={
                                row.childNeed === item.id
                                  ? "is-active"
                                  : undefined
                              }
                              onClick={() =>
                                updateCompanion(row.key, {
                                  childNeed: item.id,
                                })
                              }
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                        <Select
                          className="cabinet-guests-child-need-select"
                          label="Посадка дитини"
                          value={row.childNeed ?? "kids_table"}
                          aria-label={`Посадка дитини +1 ${index + 1}`}
                          onChange={(e) =>
                            updateCompanion(row.key, {
                              childNeed: e.target.value as ChildNeed,
                            })
                          }
                        >
                          {CHILD_NEED_OPTIONS.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                        </Select>
                      </>
                    ) : null}
                  </div>
                ))}

                <button
                  type="button"
                  className="cabinet-guests-plusone"
                  onClick={addCompanion}
                >
                  <IconAddCircle size={20} />
                  Додати +1
                </button>
              </div>

              <Select
                label="Сторона нареченого чи нареченої"
                value={side}
                onChange={(e) => setSide(e.target.value as GuestSide | "")}
              >
                <option value="">Обрати сторону</option>
                <option value="BRIDE">{ownerName || "Наречена"}</option>
                <option value="GROOM">{partnerName || "Наречений"}</option>
                <option value="BOTH">Спільні</option>
              </Select>

              <div className="cabinet-guests-invite-box">
                <p className="cabinet-guests-invite-title">Запрошення</p>
                <Field
                  label="Спосіб запрошення"
                  className="cabinet-guests-invite-method-field"
                >
                  <div className="cabinet-guests-methods" role="group">
                    {INVITE_METHODS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`cabinet-guests-method${
                          method === item.id ? " is-active" : ""
                        }`}
                        onClick={() => {
                          setMethod(item.id);
                          if (item.id === "meet") {
                            setInviteStatus("invited");
                            setRsvpStatus("YES");
                          }
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </Field>
                {method === "phone" ||
                method === "viber" ||
                method === "messenger" ? (
                  <PhoneInput
                    label={contactLabel(method)}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                ) : (
                  <TextInput
                    label={contactLabel(method)}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={
                      method === "telegram"
                        ? "Наприклад: +38095 437 62 34 або @imya_korystuvacha"
                        : method === "email"
                          ? "email@example.com"
                          : "+380"
                    }
                  />
                )}
                <Select
                  label="Статус"
                  value={inviteStatus}
                  onChange={(e) =>
                    setInviteStatus(e.target.value as "not_invited" | "invited")
                  }
                >
                  <option value="not_invited">Не запрошено</option>
                  <option value="invited">Запрошено</option>
                </Select>

                {inviteStatus === "invited" ? (
                <Field label="Результат запрошення">
                  <div className="cabinet-guests-rsvp-list">
                    <div className="cabinet-guests-rsvp-row">
                      <span className="cabinet-guests-rsvp-name">
                        {name.trim() || "Основний гість"}
                      </span>
                      <Select
                        value={rsvpStatus}
                        aria-label={`Результат: ${name.trim() || "основний гість"}`}
                        className={`cabinet-guests-rsvp-select is-${RSVP_UI[rsvpStatus].tone}`}
                        startAdornment={
                          <StatusIcon tone={RSVP_UI[rsvpStatus].tone} />
                        }
                        onChange={(e) =>
                          setRsvpStatus(e.target.value as RsvpStatus)
                        }
                      >
                        <option value="YES">Прийде</option>
                        <option value="MAYBE">Можливо прийде</option>
                        <option value="NO">Не прийде</option>
                        <option value="PENDING">Ще не відповіли</option>
                      </Select>
                    </div>
                    {companions.map((row, index) => {
                      const companionUi = RSVP_UI[row.rsvpStatus];
                      return (
                        <div key={row.key} className="cabinet-guests-rsvp-row">
                          <span className="cabinet-guests-rsvp-name">
                            {row.name.trim() || `+1 #${index + 1}`}
                          </span>
                          <Select
                            value={row.rsvpStatus}
                            aria-label={`Результат: ${
                              row.name.trim() || `+1 #${index + 1}`
                            }`}
                            className={`cabinet-guests-rsvp-select is-${companionUi.tone}`}
                            startAdornment={
                              <StatusIcon tone={companionUi.tone} />
                            }
                            onChange={(e) =>
                              updateCompanion(row.key, {
                                rsvpStatus: e.target.value as RsvpStatus,
                              })
                            }
                          >
                            <option value="YES">Прийде</option>
                            <option value="MAYBE">Можливо прийде</option>
                            <option value="NO">Не прийде</option>
                            <option value="PENDING">Ще не відповіли</option>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                </Field>
                ) : null}
              </div>
      </CabinetOverlay>

      {importOpen ? (
        <GuestsImportCsvModal
          busy={busy}
          onClose={() => setImportOpen(false)}
          onImport={onImportCsv}
        />
      ) : null}

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Видалити гостя"
        description={
          deleteTarget
            ? `Ви впевнені, що хочете видалити «${deleteTarget.name}»?`
            : ""
        }
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function StatusIcon({ tone }: { tone: "yes" | "no" | "maybe" | "pending" }) {
  if (tone === "yes") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
        <path fill="currentColor" d="M6.2 11.4 2.8 8l1.1-1.1 2.3 2.3 5-5L12.3 5z" />
      </svg>
    );
  }
  if (tone === "no") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
        <path
          fill="currentColor"
          d="M4.2 3.1 3.1 4.2 6.9 8l-3.8 3.8 1.1 1.1L8 9.1l3.8 3.8 1.1-1.1L9.1 8l3.8-3.8-1.1-1.1L8 6.9 4.2 3.1z"
        />
      </svg>
    );
  }
  if (tone === "maybe") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M6.2 6.2a1.8 1.8 0 1 1 2.5 1.6c-.5.3-.9.7-.9 1.4"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="8" cy="11.4" r="0.9" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 4.5V8l2.2 1.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GuestsPage() {
  return (
    <RequireAuth roles={["COUPLE"]}>
      <GuestsInner />
    </RequireAuth>
  );
}
