"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconAddCircle, IconQuickAdd } from "@/components/cabinet-task-icons";
import { IconClose } from "@/components/icon-close";
import { CabinetEmptyState } from "@/components/cabinet-empty-state";
import { CabinetPageHeader } from "@/components/cabinet-page-header";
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
import { IconButton } from "@/components/ui/icon-button";
import { DateInput } from "@/components/ui/date-input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CabinetContextMenu,
  CabinetContextMenuDivider,
  CabinetContextMenuItem,
} from "@/components/cabinet-context-menu";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { CabinetOverlay } from "@/components/ui/cabinet-overlay";
import { IconEdit } from "@/components/icon-edit";
import { IconMore } from "@/components/icon-more";
import { IconTrash } from "@/components/icon-trash";
import {
  TaskResponsibleAvatar,
} from "@/components/responsible-avatar";
import { TaskAssigneeMenuBlock } from "@/components/task-assignee-menu";
import { PartnerInviteBanner } from "@/components/partner-invite-banner";
import { SmartPlanningWizard } from "@/components/smart-planning-wizard";
import { PageLoader } from "@/components/ui-loader";
import { RequireAuth } from "@/components/require-auth";
import { CabinetFilterGroup } from "@/components/cabinet-filter-group";
import { CabinetFiltersSheet } from "@/components/cabinet-filters-sheet";
import { CabinetFormActions } from "@/components/cabinet-form-actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TextInput } from "@/components/ui/text-input";
import {
  createPartnerInvite,
  createSmartPlanTasks,
  createTask,
  deleteTask,
  getMyWedding,
  updateTask,
  type TaskAssignee,
  type TaskStatus,
  type Wedding,
  type WeddingTask,
} from "@/lib/dashboard-api";
import { knownWeddingDate } from "@/lib/known-wedding-date";
import {
  planCategorySlug,
  pluralTasks,
  smartBannerKey,
  smartPlanDoneKey,
  type PlanTask,
} from "@/lib/smart-planning";
import { toast } from "@/lib/toast";
import { useAnimatedProgress } from "@/lib/use-animated-progress";
import { useAuthStore } from "@/lib/auth-store";
import {
  isUncategorizedStarter,
  PLAN_CATEGORY_OPTIONS,
  planCategoryLabel,
  planCategoryOf,
  planCategoryToSlug,
  taskCategorySlug,
  type PlanCategory,
} from "@/lib/plan-categories";
import "@/styles/cabinet/cabinet.scss";
import { useStaggerOnce } from "@/hooks/use-stagger-once";

type StatusFilter = "all" | "open" | "done";
type TypeFilter = "all" | PlanCategory;
type DueFilter = "all" | "soon" | "week" | "overdue" | "nodate";
type WhoFilter = "all" | "owner" | "partner";
type SortMode = "urgent" | "date" | "alpha" | "recent";
type TaskWho = TaskAssignee;

type ChecklistRow = WeddingTask & {
  effectiveDue: string | null;
  taskType: PlanCategory;
  who: TaskWho;
};

const TYPE_OPTIONS: Array<{ id: TypeFilter; label: string }> = [
  { id: "all", label: "Всі" },
  // Ті самі категорії, що у формі й в апці: блоки розумного планування + «Інше»
  ...PLAN_CATEGORY_OPTIONS.map(({ value, label }) => ({ id: value, label })),
];

const DEFAULT_FILTERS = {
  status: "all" as StatusFilter,
  type: "all" as TypeFilter,
  due: "all" as DueFilter,
  who: "all" as WhoFilter,
};

const TASK_WHO_VALUES: TaskWho[] = [
  "owner",
  "partner",
  "both",
  "none",
  "other",
];

function inviteDismissKey(weddingId: string) {
  return `fata-dashboard-invite-dismissed:${weddingId}`;
}

function resolveTaskWho(task: WeddingTask): TaskWho {
  if (task.assignee && TASK_WHO_VALUES.includes(task.assignee)) {
    return task.assignee;
  }
  return "none";
}

function formatTaskDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

function effectiveDueFor(task: WeddingTask, _weddingDate: string) {
  // Only a real dueDate — never invent suggested/plan dates in the list
  return task.dueDate ? task.dueDate.slice(0, 10) : null;
}

/** Іскри — «розумне планування» (як в апці). */
function IconSparkles() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10 3.5L11.7 8.3L16.5 10L11.7 11.7L10 16.5L8.3 11.7L3.5 10L8.3 8.3L10 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M18 14.5L18.8 16.7L21 17.5L18.8 18.3L18 20.5L17.2 18.3L15 17.5L17.2 16.7L18 14.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

function resolveTaskType(
  slug: string | null | undefined,
  title: string,
): PlanCategory {
  return planCategoryOf(slug, title);
}

function matchesTypeFilter(
  taskType: ChecklistRow["taskType"],
  filter: TypeFilter,
) {
  if (filter === "all") return true;
  return taskType === filter;
}

function taskDateTone(due: string | null, isDone: boolean) {
  if (!due || isDone) return "";
  const today = new Date().toISOString().slice(0, 10);
  if (due < today) return " is-overdue";
  const soon = new Date();
  soon.setDate(soon.getDate() + 30);
  if (due <= soon.toISOString().slice(0, 10)) return " is-soon";
  return "";
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

function ChecklistInner() {
  const staggerRef = useStaggerOnce();
  const user = useAuthStore((s) => s.user);
  const searchParams = useSearchParams();
  const router = useRouter();
  const editHandledRef = useRef<string | null>(null);
  // Виконані на момент входу — внизу списку; під час сесії порядок не стрибає.
  const doneOnLoadRef = useRef<Set<string>>(new Set());
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [dueFilter, setDueFilter] = useState<DueFilter>("all");
  const [whoFilter, setWhoFilter] = useState<WhoFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("urgent");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState<StatusFilter>("all");
  const [draftType, setDraftType] = useState<TypeFilter>("all");
  const [draftDue, setDraftDue] = useState<DueFilter>("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDue, setNewDue] = useState("");
  const [newType, setNewType] = useState<PlanCategory | "">("");
  const [newWho, setNewWho] = useState<TaskWho>("none");
  const [newOtherName, setNewOtherName] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [showSmartBanner, setShowSmartBanner] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const search = useListSearch();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ChecklistRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const loaded = await getMyWedding();
        doneOnLoadRef.current = new Set(
          (loaded?.tasks ?? []).filter((t) => t.status === "DONE").map((t) => t.id),
        );
        setWedding(loaded);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Помилка завантаження");
        setWedding(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!wedding) return;
    try {
      const dismissed =
        localStorage.getItem(smartBannerKey(wedding.id)) === "1";
      const done = localStorage.getItem(smartPlanDoneKey(wedding.id)) === "1";
      setShowSmartBanner(!dismissed && !done);
      setInviteDismissed(
        localStorage.getItem(inviteDismissKey(wedding.id)) === "1",
      );
    } catch {
      setShowSmartBanner(true);
    }
  }, [wedding]);

  useEffect(() => {
    if (searchParams.get("smart") === "1") {
      setWizardOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!filtersOpen) return;

    setDraftStatus(statusFilter);
    setDraftType(typeFilter);
    setDraftDue(
      dueFilter === "soon" || dueFilter === "nodate" ? "all" : dueFilter,
    );
    // Sync draft only when opening the sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersOpen]);

  useMenuOutsideClose(Boolean(menuOpenId), () => setMenuOpenId(null));

  const fallbackNames = (user?.name ?? "")
    .split(/\s+(?:і|&|\+)\s+/i)
    .map((name) => name.trim());
  const partnerOneName =
    wedding?.partnerOneName || fallbackNames[0] || user?.name || "Оля";
  const partnerTwoName = wedding?.partnerTwoName || fallbackNames[1] || "Партнер";
  const ownerShort = firstName(partnerOneName) || "Оля";
  const partnerShort = firstName(partnerTwoName) || "Партнер";
  const oneInitial = partnerOneName.trim().charAt(0).toUpperCase();
  const twoInitial = partnerTwoName.trim().charAt(0).toUpperCase();
  const partnerInitials =
    oneInitial && twoInitial
      ? `${oneInitial}&${twoInitial}`
      : oneInitial || twoInitial || "П";

  const rows: ChecklistRow[] = useMemo(() => {
    if (!wedding) return [];
    return wedding.tasks.map((task) => {
      const effectiveDue = effectiveDueFor(task, wedding.date);
      return {
        ...task,
        effectiveDue,
        taskType: resolveTaskType(task.categorySlug, task.title),
        who: resolveTaskWho(task),
      };
    });
  }, [wedding]);

  const existingTemplateIds = useMemo(
    () =>
      new Set(
        (wedding?.tasks ?? [])
          .map((task) => task.templateId)
          .filter((id): id is string => Boolean(id)),
      ),
    [wedding],
  );

  const today = new Date().toISOString().slice(0, 10);
  const soonLimit = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  }, []);
  const weekLimit = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }, []);

  const counts = useMemo(() => {
    const status = { all: rows.length, open: 0, done: 0 };
    const types = Object.fromEntries(
      TYPE_OPTIONS.map((opt) => [opt.id, opt.id === "all" ? rows.length : 0]),
    ) as Record<TypeFilter, number>;
    const due = {
      all: rows.length,
      soon: 0,
      week: 0,
      overdue: 0,
      nodate: 0,
    };
    const who = { all: rows.length, owner: 0, partner: 0 };

    for (const row of rows) {
      if (row.status === "DONE") status.done += 1;
      else status.open += 1;
      types[row.taskType] += 1;
      if (row.who === "owner" || row.who === "both") who.owner += 1;
      if (row.who === "partner" || row.who === "both") who.partner += 1;
      if (!row.effectiveDue) due.nodate += 1;
      else if (row.effectiveDue < today && row.status !== "DONE") due.overdue += 1;
      else {
        if (row.effectiveDue <= soonLimit) due.soon += 1;
        if (row.effectiveDue <= weekLimit) due.week += 1;
      }
    }
    return { status, types, due, who };
  }, [rows, today, soonLimit, weekLimit]);

  const sortRows = useCallback(
    (list: ChecklistRow[]) =>
      list.sort((a, b) => {
        const aDone = doneOnLoadRef.current.has(a.id) ? 1 : 0;
        const bDone = doneOnLoadRef.current.has(b.id) ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        if (sortMode === "alpha") {
          return a.title.localeCompare(b.title, "uk");
        }
        if (sortMode === "recent") {
          // cuid() ids start with a creation timestamp, so newer ids sort later.
          return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
        }
        const aDue = a.effectiveDue ?? "9999-99-99";
        const bDue = b.effectiveDue ?? "9999-99-99";
        if (sortMode === "urgent") {
          const aOver = a.effectiveDue && a.effectiveDue < today ? 0 : 1;
          const bOver = b.effectiveDue && b.effectiveDue < today ? 0 : 1;
          if (aOver !== bOver) return aOver - bOver;
        }
        if (aDue !== bDue) return aDue.localeCompare(bDue);
        return a.sortOrder - b.sortOrder;
      }),
    [sortMode, today],
  );

  // Десктоп: пошук разом з фільтрами («І») і сортуванням.
  const filtered = useMemo(() => {
    const list = rows.filter((row) => {
      if (!mobileSearchOpen && !matchesSearch(row.title, search.term)) {
        return false;
      }
      if (statusFilter === "open" && row.status === "DONE") return false;
      if (statusFilter === "done" && row.status !== "DONE") return false;
      if (!matchesTypeFilter(row.taskType, typeFilter)) return false;
      if (whoFilter === "owner" && row.who !== "owner" && row.who !== "both") {
        return false;
      }
      if (
        whoFilter === "partner" &&
        row.who !== "partner" &&
        row.who !== "both"
      ) {
        return false;
      }
      if (dueFilter === "nodate" && row.effectiveDue) return false;
      if (dueFilter === "overdue") {
        if (!row.effectiveDue || row.effectiveDue >= today || row.status === "DONE") {
          return false;
        }
      }
      if (dueFilter === "soon") {
        if (
          !row.effectiveDue ||
          row.effectiveDue < today ||
          row.effectiveDue > soonLimit
        ) {
          return false;
        }
      }
      if (dueFilter === "week") {
        if (
          !row.effectiveDue ||
          row.effectiveDue < today ||
          row.effectiveDue > weekLimit
        ) {
          return false;
        }
      }
      return true;
    });
    return sortRows(list);
  }, [
    rows,
    statusFilter,
    typeFilter,
    dueFilter,
    whoFilter,
    sortRows,
    today,
    soonLimit,
    weekLimit,
    search.term,
    mobileSearchOpen,
  ]);

  // Мобільний: пошук по всьому списку, без фільтрів.
  const mobileResults = useMemo(
    () =>
      mobileSearchOpen && search.term
        ? sortRows(rows.filter((row) => matchesSearch(row.title, search.term)))
        : [],
    [rows, sortRows, search.term, mobileSearchOpen],
  );
  const mobilePaged = usePagedVisible(mobileResults, {
    resetDeps: [sortMode, search.term],
  });

  function closeMobileSearch() {
    search.clear();
    setMobileSearchOpen(false);
  }

  const activeFilterCount = [
    statusFilter !== "all",
    typeFilter !== "all",
    dueFilter !== "all",
    whoFilter !== "all",
  ].filter(Boolean).length;
  const filtersActive = activeFilterCount > 0;

  function applyDraftFilters() {
    setStatusFilter(draftStatus);
    setTypeFilter(draftType);
    setDueFilter(draftDue);
    setFiltersOpen(false);
  }

  function resetDraftFilters() {
    setDraftStatus(DEFAULT_FILTERS.status);
    setDraftType(DEFAULT_FILTERS.type);
    setDraftDue(DEFAULT_FILTERS.due);
  }

  function resetAllFilters() {
    setStatusFilter(DEFAULT_FILTERS.status);
    setTypeFilter(DEFAULT_FILTERS.type);
    setDueFilter(DEFAULT_FILTERS.due);
    setWhoFilter(DEFAULT_FILTERS.who);
  }

  const { visible, hasMore, showMore } = usePagedVisible(filtered, {
    resetDeps: [
      statusFilter,
      typeFilter,
      dueFilter,
      whoFilter,
      sortMode,
      search.term,
    ],
  });
  const doneCount = counts.status.done;
  const totalCount = counts.status.all;
  const remaining = totalCount - doneCount;
  const progress =
    totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const { displayPercent, barWidth } = useAnimatedProgress(progress);

  const isOwner = (wedding?.myRole ?? "OWNER") === "OWNER";
  const hasPartner = (wedding?.members ?? []).some(
    (member) => member.role === "PARTNER",
  );
  const inviteName = partnerShort.trim() || "партнера";
  const showInviteTask = Boolean(
    wedding && isOwner && !hasPartner && !inviteDismissed,
  );

  function patchLocal(taskId: string, patch: Partial<WeddingTask>) {
    setWedding((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId ? { ...t, ...patch } : t,
            ),
          }
        : prev,
    );
  }

  async function onToggle(task: ChecklistRow) {
    const next: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
    patchLocal(task.id, { status: next });
    try {
      await updateTask(task.id, { status: next });
    } catch (err) {
      patchLocal(task.id, { status: task.status });
      toast.error(err instanceof Error ? err.message : "Не оновлено");
    }
  }

  function typeToSlug(type: PlanCategory | "") {
    return type ? planCategoryToSlug(type) : "other";
  }

  function resetDrawer() {
    setEditingId(null);
    setNewTitle("");
    setNewDue("");
    setNewType("");
    setNewWho("none");
    setNewOtherName("");
  }

  function closeDrawer() {
    setDrawerOpen(false);
    window.setTimeout(() => resetDrawer(), 320);
  }

  function openCreate() {
    resetDrawer();
    setDrawerOpen(true);
  }

  function openEdit(task: ChecklistRow) {
    setEditingId(task.id);
    setNewTitle(task.title);
    // Only real dueDate — never suggested/plan dates in the form
    setNewDue(task.dueDate?.slice(0, 10) ?? "");
    setNewType(task.taskType);
    setNewWho(task.who);
    setNewOtherName(task.assigneeName?.trim() ?? "");
    setMenuOpenId(null);
    setDrawerOpen(true);
  }

  useEffect(() => {
    const editId = searchParams.get("edit");
    if (!editId || rows.length === 0) return;
    if (editHandledRef.current === editId) return;
    const task = rows.find((t) => t.id === editId);
    if (!task) return;
    editHandledRef.current = editId;
    openEdit(task);
    router.replace("/checklist", { scroll: false });
  }, [searchParams, rows, router]);

  async function onSaveTask(e: FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !wedding) return;
    const dueDate = newDue.trim() ? newDue.trim() : null;
    setAdding(true);
    try {
      const otherName =
        newWho === "other" ? newOtherName.trim() || null : null;
      if (editingId) {
        const existing = wedding.tasks.find((t) => t.id === editingId);
        const payload: {
          title?: string;
          categorySlug?: string;
          dueDate: string | null;
          assignee: TaskAssignee;
          assigneeName: string | null;
        } = {
          dueDate,
          assignee: newWho,
          assigneeName: otherName,
        };
        if (existing?.isCustom) {
          payload.title = title;
        }
        if (
          existing &&
          newType &&
          newType !== resolveTaskType(existing.categorySlug, existing.title)
        ) {
          // Стартові задачі зберігають основу: starter-plan@<кабінет>@<план>
          payload.categorySlug = taskCategorySlug(existing.categorySlug, newType);
        }
        const updated = await updateTask(editingId, payload);
        patchLocal(editingId, updated);
      } else {
        const created = await createTask({
          title,
          ...(dueDate ? { dueDate } : {}),
          categorySlug: typeToSlug(newType),
          sortOrder: newWho === "partner" ? 1 : 0,
          assignee: newWho,
          assigneeName: otherName,
        });
        setWedding((prev) =>
          prev ? { ...prev, tasks: [...prev.tasks, created] } : prev,
        );
      }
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
      setAdding(false);
    }
  }

  async function onSetAssignee(
    task: ChecklistRow,
    assignee: TaskAssignee,
    options?: { keepMenuOpen?: boolean; assigneeName?: string | null },
  ) {
    if (!options?.keepMenuOpen) setMenuOpenId(null);
    const nextName =
      assignee === "other"
        ? (options?.assigneeName !== undefined
            ? options.assigneeName
            : (task.assigneeName ?? null))
        : null;
    const sameWho = task.who === assignee;
    const sameName =
      assignee !== "other" ||
      (task.assigneeName?.trim() ?? "") === (nextName?.trim() ?? "");
    if (sameWho && sameName) return;
    patchLocal(task.id, {
      assignee,
      assigneeName: nextName,
    });
    try {
      const updated = await updateTask(task.id, {
        assignee,
        assigneeName: nextName,
      });
      patchLocal(task.id, updated);
    } catch (err) {
      patchLocal(task.id, {
        assignee: task.assignee ?? null,
        assigneeName: task.assigneeName ?? null,
      });
      toast.error(err instanceof Error ? err.message : "Не оновлено");
    }
  }

  function requestDelete(task: ChecklistRow) {
    setMenuOpenId(null);
    setDeleteTarget(task);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget.id);
      setWedding((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.filter((t) => t.id !== deleteTarget.id),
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

  function dismissSmartBanner() {
    setShowSmartBanner(false);
    if (!wedding) return;
    try {
      localStorage.setItem(smartBannerKey(wedding.id), "1");
    } catch {
      /* ignore */
    }
  }

  async function onInvitePartner() {
    setInviteBusy(true);
    try {
      const invite = await createPartnerInvite();
      const url = `${window.location.origin}${invite.path}`;
      await navigator.clipboard.writeText(url);
      toast.success("Лінк скопійовано", "Надішли партнеру — діятиме 14 днів");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не створено лінк");
    } finally {
      setInviteBusy(false);
    }
  }

  function onDismissInvite() {
    setInviteDismissed(true);
    if (!wedding) return;
    try {
      localStorage.setItem(inviteDismissKey(wedding.id), "1");
    } catch {
      /* ignore */
    }
  }

  async function onSmartPlanComplete(planTasks: PlanTask[]) {
    if (!wedding) return;
    let created: WeddingTask[];
    try {
      created = await createSmartPlanTasks(
        planTasks.map((task) => ({
          templateId: task.id,
          title: task.labels.step3,
          categorySlug: planCategorySlug(task.category),
          ...(task.dueDate ? { dueDate: task.dueDate } : {}),
          isUrgent: task.isUrgent,
        })),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося додати завдання");
      return;
    }

    const starter = wedding.tasks.find(
      (t) =>
        !t.isCustom &&
        (t.categorySlug?.split("@")[0] === "starter-plan" ||
          t.title === "Побудувати список завдань"),
    );
    if (starter && starter.status !== "DONE") {
      try {
        await updateTask(starter.id, { status: "DONE" });
        patchLocal(starter.id, { status: "DONE" });
      } catch {
        /* ignore */
      }
    }

    setWedding((prev) =>
      prev ? { ...prev, tasks: [...prev.tasks, ...created] } : prev,
    );

    try {
      localStorage.setItem(smartPlanDoneKey(wedding.id), "1");
      localStorage.setItem(smartBannerKey(wedding.id), "1");
      localStorage.setItem(`fata-dashboard-smart-planning:${wedding.id}`, "1");
    } catch {
      /* ignore */
    }

    setShowSmartBanner(false);
    setWizardOpen(false);
    toast.success(
      created.length > 0
        ? `Додано ${created.length} ${pluralTasks(created.length)}`
        : "План оновлено",
    );
  }

  if (loading) {
    return <PageLoader label="Завантажуємо задачі…" />;
  }

  if (!wedding) {
    return (
      <div className="cabinet-tasks-page">
        <CabinetPageHeader title="Завдання" />
        <CabinetEmptyState
          variant="soft"
          description="Спочатку збережи дату весілля в огляді — тоді відкриється список задач."
          actions={
            <Link href="/dashboard" className="cabinet-empty-soft-link">
              До огляду
            </Link>
          }
        />
        {error ? <p className="cabinet-tasks-error">{error}</p> : null}
      </div>
    );
  }

  function renderTaskRow(task: ChecklistRow) {
    const done = task.status === "DONE";
    // Стартові задачі (список, гості, витрати) без обраної категорії — без тега «Інше»
    const showTag = !isUncategorizedStarter(task.categorySlug);
    return (
      <li
        key={task.id}
        className={`cabinet-task-row${done ? " is-done" : ""}`}
      >
        <Checkbox
          checked={done}
          aria-label={done ? "Повернути в роботу" : "Виконано"}
          onCheckedChange={() => void onToggle(task)}
        />
        <div className="cabinet-task-body">
          <div className="cabinet-task-main">
            <p className="cabinet-task-title">{task.title}</p>
            {showTag ? (
              <span className={`cabinet-task-tag is-plan-${task.taskType}`}>
                {planCategoryLabel(task.taskType)}
              </span>
            ) : null}
          </div>
          <div className="cabinet-task-meta-wrap">
            <span
              className={`cabinet-task-date${
                task.effectiveDue
                  ? taskDateTone(task.effectiveDue, done)
                  : ""
              }`}
            >
              {task.effectiveDue
                ? formatTaskDate(task.effectiveDue)
                : null}
            </span>
            <div className="cabinet-task-actions">
              <span className="cabinet-task-assignee-slot">
                <TaskResponsibleAvatar
                  who={task.who}
                  ownerName={ownerShort}
                  partnerName={partnerShort}
                  otherName={task.assigneeName}
                />
              </span>
              <div className="cabinet-ctx-menu-wrap">
                <IconButton
                  variant="ghost"
                  aria-label="Меню завдання"
                  aria-expanded={menuOpenId === task.id}
                  icon={<IconMore />}
                  onClick={() =>
                    setMenuOpenId((id) =>
                      id === task.id ? null : task.id,
                    )
                  }
                />
                {menuOpenId === task.id ? (
                  <CabinetContextMenu>
                    <CabinetContextMenuItem
                      icon={<IconEdit />}
                      onClick={() => openEdit(task)}
                    >
                      Редагувати
                    </CabinetContextMenuItem>
                    <CabinetContextMenuItem
                      icon={<IconTrash />}
                      danger
                      onClick={() => requestDelete(task)}
                    >
                      Видалити
                    </CabinetContextMenuItem>

                    <CabinetContextMenuDivider />
                    <TaskAssigneeMenuBlock
                      who={task.who}
                      otherName={task.assigneeName}
                      ownerName={ownerShort}
                      partnerName={partnerShort}
                      onSelect={(assignee) =>
                        void onSetAssignee(task, assignee, {
                          keepMenuOpen: assignee === "other",
                        })
                      }
                      onSaveOtherName={(name) => {
                        setMenuOpenId(null);
                        void onSetAssignee(task, "other", {
                          assigneeName: name || null,
                        });
                      }}
                    />
                  </CabinetContextMenu>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </li>
    );
  }

  return (
    <div className="cabinet-tasks-page">
      <CabinetPageHeader
        title="Завдання"
        initials={partnerInitials}
        actions={
          <>
            {/* Банер закрито — розумне планування лишається кнопкою в шапці (як в апці) */}
            {wedding && !showSmartBanner ? (
              <button
                type="button"
                className="cabinet-search-button cabinet-smart-button"
                aria-label="Розумне планування"
                title="Розумне планування"
                onClick={() => setWizardOpen(true)}
              >
                <IconSparkles />
              </button>
            ) : null}
            <CabinetSearchButton
              className="cabinet-search-button--mobile"
              label="Пошук завдань"
              onClick={() => {
                search.clear();
                setMobileSearchOpen(true);
              }}
            />
            <IconButton
              variant="quick-add"
              aria-label="Додати завдання"
              icon={<IconQuickAdd />}
              onClick={openCreate}
            />
          </>
        }
      />

      {error ? <p className="cabinet-tasks-error">{error}</p> : null}

      <article className="cabinet-tasks-progress">
        <div className="cabinet-tasks-progress-head">
          <div className="cabinet-tasks-progress-left">
            <p className="cabinet-tasks-progress-value">{displayPercent}%</p>
            <p className="cabinet-tasks-progress-label">готовність весілля</p>
          </div>
          <span className="cabinet-tasks-progress-ratio">
            {doneCount}/{totalCount}
          </span>
        </div>
        <div className="cabinet-tasks-progress-bar">
          <span style={{ width: `${barWidth}%` }} />
        </div>
        <div className="cabinet-tasks-progress-meta">
          <span>{doneCount} виконано</span>
          <span>{remaining} залишилось</span>
        </div>
      </article>

      <CabinetMobileFiltersBar
        onOpenFilters={() => setFiltersOpen(true)}
        filtersActive={filtersActive}
        activeFilterCount={activeFilterCount}
        sortValue={sortMode}
        onSortChange={(value) => setSortMode(value as SortMode)}
        sortOptions={[
          { value: "urgent", label: "Термінові зверху" },
          { value: "date", label: "За датою" },
          { value: "alpha", label: "За алфавітом" },
          { value: "recent", label: "Недавно додані" },
        ]}
      />

      <div className="cabinet-tasks-layout">
        <aside className="cabinet-tasks-filters">
          <CabinetFilterGroup
            title="Статус"
            items={[
              { id: "all", label: "Всі", count: counts.status.all },
              { id: "open", label: "Не виконано", count: counts.status.open },
              { id: "done", label: "Виконано", count: counts.status.done },
            ]}
            active={statusFilter}
            onChange={(id) => setStatusFilter(id as StatusFilter)}
          />
          <CabinetFilterGroup
            title="Категорія"
            items={TYPE_OPTIONS.map((opt) => ({
              id: opt.id,
              label: opt.label,
              count: counts.types[opt.id],
            }))}
            active={typeFilter}
            onChange={(id) => setTypeFilter(id as TypeFilter)}
          />
          <CabinetFilterGroup
            title="За терміном"
            items={[
              { id: "all", label: "Всі", count: counts.due.all },
              { id: "soon", label: "Найближчі 30 днів", count: counts.due.soon },
              {
                id: "overdue",
                label: "Протерміновані",
                count: counts.due.overdue,
              },
              { id: "nodate", label: "Без дати", count: counts.due.nodate },
            ]}
            active={dueFilter}
            onChange={(id) => setDueFilter(id as DueFilter)}
          />
          <CabinetFilterGroup
            title="Чиє завдання"
            items={[
              { id: "all", label: "Всі", count: counts.who.all },
              { id: "owner", label: ownerShort, count: counts.who.owner },
              { id: "partner", label: partnerShort, count: counts.who.partner },
            ]}
            active={whoFilter}
            onChange={(id) => setWhoFilter(id as WhoFilter)}
          />
        </aside>

        <section className="cabinet-tasks-list-panel">
          <div className="cabinet-tasks-list-head">
            <h2>
              Список завдань
              {search.term ? ` (${filtered.length})` : null}
            </h2>
            <div className="cabinet-tasks-list-actions">
              <CabinetSearch
                value={search.query}
                onChange={search.setQuery}
                open={searchOpen}
                onOpenChange={setSearchOpen}
                placeholder="Пошук завдань"
              />
              <Select
                className="cabinet-tasks-sort"
                size="m"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Сортування"
              >
                <option value="urgent">Термінові зверху</option>
                <option value="date">За датою</option>
                <option value="alpha">За алфавітом</option>
                <option value="recent">Недавно додані</option>
              </Select>
              <Button
                type="button"
                tone="ink"
                size="s"
                className={`cabinet-tasks-add-btn${
                  searchOpen ? " cabinet-tasks-add-btn--icon" : ""
                }`}
                aria-label={searchOpen ? "Додати завдання" : undefined}
                onClick={openCreate}
              >
                <IconAddCircle />
                {searchOpen ? null : "Додати завдання"}
              </Button>
            </div>
          </div>

          {showInviteTask ? (
            <PartnerInviteBanner
              partnerName={inviteName}
              busy={inviteBusy}
              onInvite={() => void onInvitePartner()}
              onDismiss={onDismissInvite}
            />
          ) : null}

          {visible.length === 0 && search.term && rows.length > 0 ? (
            <CabinetSearchEmpty
              query={search.query}
              onClear={search.clear}
              filtersActive={filtersActive}
            />
          ) : rows.length === 0 && showSmartBanner ? null : visible.length === 0 ? (
            // Задач немає зовсім, але світиться розумне планування — банер нижче і є порожній стан.
            <CabinetEmptyState
              variant="soft"
              description={
                rows.length === 0
                  ? "Поки немає завдань. Додай перше або запусти розумне планування."
                  : "Немає задач у цьому фільтрі."
              }
              actions={
                rows.length === 0 ? (
                  <>
                    <button
                      type="button"
                      className="cabinet-empty-soft-primary"
                      onClick={openCreate}
                    >
                      Додати завдання
                    </button>
                    <button
                      type="button"
                      className="cabinet-empty-soft-link"
                      onClick={() => setWizardOpen(true)}
                    >
                      Розумне планування
                    </button>
                  </>
                ) : filtersActive ? (
                  <button
                    type="button"
                    className="cabinet-empty-soft-link"
                    onClick={resetAllFilters}
                  >
                    Скинути фільтри
                  </button>
                ) : undefined
              }
            />
          ) : (
            <ul ref={staggerRef} className="cabinet-task-list">
              {visible.map(renderTaskRow)}
            </ul>
          )}

          {showSmartBanner ? (
            <aside className="cabinet-smart-banner" aria-label="Розумне планування">
              <button
                type="button"
                className="cabinet-smart-banner-close"
                aria-label="Закрити"
                onClick={dismissSmartBanner}
              >
                <IconClose />
              </button>
              <h3>Розумне планування весілля</h3>
              <p>
                Ми зібрали завдання, які найчастіше виникають під час підготовки
                до весілля. Створіть свій персональний план.
              </p>
              <button
                type="button"
                className="cabinet-smart-banner-cta"
                onClick={() => setWizardOpen(true)}
              >
                Почати
              </button>
            </aside>
          ) : null}

          <CabinetShowMore hasMore={hasMore} onShowMore={showMore} />
        </section>
      </div>

      <CabinetSearchScreen
        open={mobileSearchOpen}
        value={search.query}
        onChange={search.setQuery}
        onClose={closeMobileSearch}
        placeholder="Пошук завдань"
      >
        {search.term ? (
          mobileResults.length === 0 ? (
            <CabinetSearchEmpty
              variant="screen"
              itemsLabel="завдань"
              query={search.query}
              onClear={search.clear}
            />
          ) : (
            <>
              <ul ref={staggerRef} className="cabinet-task-list">
                {mobilePaged.visible.map(renderTaskRow)}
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
          title="Статус"
          items={[
            { id: "all", label: "Всі", count: counts.status.all },
            {
              id: "open",
              label: "Не виконано",
              count: counts.status.open,
            },
            {
              id: "done",
              label: "Виконано",
              count: counts.status.done,
            },
          ]}
          active={draftStatus}
          onChange={(id) => setDraftStatus(id as StatusFilter)}
        />
        <CabinetFilterGroup
          title="Категорія"
          items={TYPE_OPTIONS.map((opt) => ({
            id: opt.id,
            label: opt.label,
            count: counts.types[opt.id],
          }))}
          active={draftType}
          onChange={(id) => setDraftType(id as TypeFilter)}
        />
        <CabinetFilterGroup
          title="За терміном"
          items={[
            { id: "all", label: "Всі", count: counts.due.all },
            {
              id: "overdue",
              label: "Прострочені",
              count: counts.due.overdue,
            },
            {
              id: "week",
              label: "Цього тижня",
              count: counts.due.week,
            },
          ]}
          active={draftDue}
          onChange={(id) => setDraftDue(id as DueFilter)}
        />
      </CabinetFiltersSheet>

      {wizardOpen ? (
        <SmartPlanningWizard
          partnerInitials={partnerInitials}
          weddingDate={knownWeddingDate(wedding)?.slice(0, 10) ?? null}
          existingTemplateIds={existingTemplateIds}
          onClose={() => setWizardOpen(false)}
          onComplete={onSmartPlanComplete}
        />
      ) : null}

      <CabinetOverlay
        open={drawerOpen}
        onClose={closeDrawer}
        title={editingId ? "Редагувати завдання" : "Додати завдання"}
        variant="drawer"
        width={500}
        panelClassName="cabinet-tasks-drawer"
        asForm
        onSubmit={onSaveTask}
        footer={
          <CabinetFormActions
            onCancel={closeDrawer}
            saveTone="black"
            saveDisabled={adding || !newTitle.trim()}
            saveLoading={adding}
            saveLoadingText="…"
          />
        }
      >
        <TextInput
          label="Назва завдання"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Наприклад, Замовити весільний торт"
          required
          disabled={Boolean(
            editingId &&
              wedding?.tasks.find((t) => t.id === editingId) &&
              !wedding.tasks.find((t) => t.id === editingId)?.isCustom,
          )}
        />
        <DateInput
          label="Дедлайн"
          value={newDue}
          onChange={(e) => setNewDue(e.target.value)}
          placeholder="Оберіть дату"
        />
        <Select
          label="Категорія"
          value={newType}
          onChange={(e) =>
            setNewType(e.target.value as PlanCategory | "")
          }
        >
          <option value="">Обрати категорію</option>
          {TYPE_OPTIONS.filter((o) => o.id !== "all").map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </Select>
        <Select
          label="Відповідальний"
          value={newWho}
          onChange={(e) => setNewWho(e.target.value as TaskWho)}
          startAdornment={
            newWho === "none" ? undefined : (
              <TaskResponsibleAvatar
                who={newWho}
                ownerName={ownerShort}
                partnerName={partnerShort}
                otherName={newOtherName}
              />
            )
          }
        >
          <option value="none">Ніхто</option>
          <option value="owner">{ownerShort}</option>
          <option value="partner">{partnerShort}</option>
          <option value="both">Обоє</option>
          <option value="other">Хтось інший</option>
        </Select>
        {newWho === "other" ? (
          <TextInput
            label="Вкажіть відповідального"
            value={newOtherName}
            onChange={(e) => setNewOtherName(e.target.value)}
            placeholder="Напишіть відповідального"
          />
        ) : null}
      </CabinetOverlay>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="Видалити завдання"
        description="Ви впевнені, що хочете видалити це завдання?"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

export function CoupleChecklistPage() {
  return (
    <RequireAuth roles={["COUPLE"]}>
      <Suspense fallback={<PageLoader label="Завантажуємо задачі…" />}>
        <ChecklistInner />
      </Suspense>
    </RequireAuth>
  );
}
