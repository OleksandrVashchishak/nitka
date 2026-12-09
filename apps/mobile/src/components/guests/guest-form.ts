// Форма гостя (крок 1.6) — стан, заповнення з наявного гостя й план збереження.
// Повторює openEdit / onSave / onSetSide з guests-page.tsx вебу: кожен +1 —
// окремий гість однієї групи (partyId у notes), прибрані з форми +1 лишаються
// гостями, але відв'язуються від групи. Нотатки збирає спільний buildGuestNotes.
import { isInvitedGuest } from "@/components/guests/guest-invited";
import {
  buildGuestNotes,
  isChildGuest,
  newPartyId,
  parseChildNeed,
  parseCompanions,
  parseInviteMethod,
  parsePartyId,
  type ChildNeed,
  type GuestCompanion,
  type InviteMethod,
} from "@/lib/guest-party";
import type { Guest, GuestInput, GuestSide, RsvpStatus } from "@/lib/guests-api";

export type CompanionDraft = GuestCompanion & { key: string; guestId?: string };

export type GuestFormState = {
  editingId: string | null;
  name: string;
  companions: CompanionDraft[];
  side: GuestSide | "";
  method: InviteMethod;
  phone: string;
  inviteStatus: "not_invited" | "invited";
  rsvpStatus: RsvpStatus;
};

export const INVITE_METHODS: readonly { id: InviteMethod; label: string }[] = [
  { id: "phone", label: "Телефоном" },
  { id: "telegram", label: "Telegram" },
  { id: "messenger", label: "Messenger" },
  { id: "viber", label: "Viber" },
  { id: "email", label: "Email" },
  { id: "meet", label: "При зустрічі" },
  { id: "other", label: "Інше" },
];

export const CHILD_NEED_OPTIONS: readonly { id: ChildNeed; label: string }[] = [
  { id: "kids_table", label: "За дитячий стіл" },
  { id: "high_chair", label: "Дитяче крісло потрібне" },
  { id: "with_parents", label: "З батьками в дорослому кріслі" },
];

/** Варіанти «Результат запрошення» у формі (у формі вебу «Не прийде», у списку — «Відмова»). */
export const RSVP_FORM_OPTIONS = [
  { value: "YES", label: "Прийде" },
  { value: "MAYBE", label: "Можливо прийде" },
  { value: "NO", label: "Не прийде" },
  { value: "PENDING", label: "Ще не відповіли" },
] as const satisfies readonly { value: RsvpStatus; label: string }[];

let keySeq = 0;
export function newCompanionKey() {
  keySeq += 1;
  return `c-${Date.now().toString(36)}-${keySeq}`;
}

export function emptyCompanion(): CompanionDraft {
  return { key: newCompanionKey(), name: "", isChild: false, childNeed: null, rsvpStatus: "PENDING" };
}

export function emptyForm(): GuestFormState {
  return {
    editingId: null,
    name: "",
    companions: [],
    side: "",
    method: "phone",
    phone: "",
    inviteStatus: "not_invited",
    rsvpStatus: "PENDING",
  };
}

/** Мітка поля контакту залежно від способу запрошення (contactLabel у вебі). */
export function contactLabel(method: InviteMethod) {
  if (method === "telegram") return "Номер телефону або Telegram нікнейм";
  if (method === "email") return "Email";
  if (method === "meet" || method === "other") return "Контакт (за бажанням)";
  return "Номер телефону";
}

export function usesPhoneMask(method: InviteMethod) {
  return method === "phone" || method === "viber" || method === "messenger";
}

export function contactPlaceholder(method: InviteMethod) {
  if (method === "telegram") return "Наприклад: +38095 437 62 34 або @imya_korystuvacha";
  if (method === "email") return "email@example.com";
  return "+380";
}

/** Зміна +1 з тими самими правилами, що updateCompanion у вебі. */
export function patchCompanion(row: CompanionDraft, patch: Partial<Omit<CompanionDraft, "key">>): CompanionDraft {
  const next = { ...row, ...patch };
  if (patch.isChild === false) next.childNeed = null;
  if (patch.isChild === true && !next.childNeed) next.childNeed = "kids_table";
  return next;
}

/** Відкрити редагування: головний гість групи — найстаріший; решта групи — як +1. */
export function formFromGuest(clicked: Guest, guests: readonly Guest[]): GuestFormState {
  const partyId = parsePartyId(clicked.notes);
  const members = partyId
    ? guests.filter((g) => parsePartyId(g.notes) === partyId).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : [clicked];
  const guest = members[0] ?? clicked;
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
  const legacy = parseCompanions(guest.notes, guest).map((row) => ({ ...row, key: newCompanionKey() }));
  return {
    editingId: guest.id,
    name: guest.name,
    companions: [...linked, ...legacy],
    side: guest.side === "OTHER" ? "BOTH" : (guest.side ?? ""),
    method: parseInviteMethod(guest.notes),
    phone: guest.phone ?? "",
    inviteStatus: isInvitedGuest(guest) ? "invited" : "not_invited",
    rsvpStatus: guest.rsvpStatus,
  };
}

export type ValidationError = "name" | "companionName";

/** Новий +1 без імені — порожній рядок: не зберігаємо його й не блокуємо збереження. */
function filledCompanions(form: GuestFormState) {
  return form.companions.filter((c) => c.guestId || c.name.trim().length > 0);
}

export function validateForm(form: GuestFormState): ValidationError | null {
  if (form.name.trim().length < 2) return "name";
  if (filledCompanions(form).some((c) => c.name.trim().length < 2)) return "companionName";
  return null;
}

export const VALIDATION_MESSAGES: Record<ValidationError, string> = {
  name: "Вкажи імʼя гостя",
  companionName: "Вкажи імʼя для кожного +1",
};

export type SavePlan = {
  /** Головний гість: створити (id = null) або оновити */
  main: { id: string | null; body: GuestInput };
  /** +1: оновити наявного або створити нового */
  extras: { id: string | undefined; body: GuestInput }[];
  /** Прибрані з форми +1 — лишаються гостями, але без групи */
  detach: { id: string; body: GuestInput }[];
  /** Імена для тосту «Додано / Оновлено» */
  names: string[];
};

export function buildSavePlan(form: GuestFormState, guests: readonly Guest[]): SavePlan {
  const name = form.name.trim();
  const extras = filledCompanions(form).map((c) => ({ ...c, name: c.name.trim() }));
  const invited = form.inviteStatus === "invited";
  // Сторону не обрано — лишаємо порожньою, нічого не вигадуємо.
  const side = form.side || undefined;
  const current = form.editingId ? guests.find((g) => g.id === form.editingId) : undefined;
  const existingPartyId = current ? parsePartyId(current.notes) : null;
  const partyId = existingPartyId ?? (extras.length > 0 ? newPartyId() : null);
  const currentChild = current ? isChildGuest(current.notes) : false;

  const main: GuestInput = {
    name,
    side,
    phone: form.phone.trim() || undefined,
    plusOne: false,
    plusOneName: undefined,
    plusOneAttending: null,
    rsvpStatus: form.rsvpStatus,
    notes:
      buildGuestNotes({
        child: currentChild,
        childNeed: currentChild && current ? parseChildNeed(current.notes) : null,
        invited,
        method: form.method,
        companions: [],
        partyId,
      }) ?? undefined,
  };

  const extraBodies = extras.map((c) => ({
    id: c.guestId,
    body: {
      name: c.name,
      side,
      plusOne: false,
      plusOneAttending: null,
      rsvpStatus: c.rsvpStatus,
      notes:
        buildGuestNotes({
          child: c.isChild,
          childNeed: c.isChild ? c.childNeed : null,
          invited,
          method: form.method,
          companions: [],
          partyId,
        }) ?? undefined,
    } satisfies GuestInput,
  }));

  const detach: SavePlan["detach"] = [];
  if (existingPartyId) {
    const kept = new Set(extras.map((c) => c.guestId));
    for (const g of guests) {
      if (g.id === form.editingId || parsePartyId(g.notes) !== existingPartyId || kept.has(g.id)) continue;
      detach.push({
        id: g.id,
        body: {
          name: g.name,
          notes:
            buildGuestNotes({
              child: isChildGuest(g.notes),
              childNeed: parseChildNeed(g.notes),
              invited: isInvitedGuest(g),
              method: parseInviteMethod(g.notes),
              companions: [],
            }) ?? undefined,
        },
      });
    }
  }

  return { main: { id: form.editingId, body: main }, extras: extraBodies, detach, names: [name, ...extras.map((c) => c.name)] };
}
