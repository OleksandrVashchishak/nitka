// Чиста логіка «Плану дня» (у вебі — всередині couple-day-plan-page.tsx і day-plan-timeline.tsx).
// Сортування, перерахунок часів і тексти тривалості — спільні з вебу (@/lib/day-plan).
import { formatDayPlanTime, parseDayPlanTime, sortDayPlanEvents, type DayPlanEvent } from "@/lib/day-plan";

export type DayPlanForm = {
  editingId: string | null;
  title: string;
  /** HH:mm */
  time: string;
  durationMin: number;
};

const DEFAULT_START = "08:00";
/** Коротші паузи між подіями — це просто перехід, їх не показуємо. */
const MIN_GAP = 15;

function endMinutes(event: DayPlanEvent) {
  return parseDayPlanTime(event.time) + Math.max(0, event.durationMin);
}

/** Нова подія починається там, де закінчується найпізніша з наявних. */
export function emptyEventForm(events: DayPlanEvent[] = []): DayPlanForm {
  const lastEnd = events.length ? Math.max(...events.map(endMinutes)) : null;
  const time = lastEnd === null ? DEFAULT_START : formatDayPlanTime(lastEnd);
  return { editingId: null, title: "", time, durationMin: 60 };
}

/** "12:00", 60 → "13:00" */
export function eventEndTime(event: DayPlanEvent) {
  return formatDayPlanTime(endMinutes(event));
}

export type EventSpacing = { kind: "overlap" | "gap"; minutes: number } | null;

/** Накладка або перерва перед подією відносно кінця попередньої (список відсортований). */
export function spacingBefore(events: DayPlanEvent[], index: number): EventSpacing {
  if (index <= 0) return null;
  const diff = parseDayPlanTime(events[index].time) - endMinutes(events[index - 1]);
  if (diff < 0) return { kind: "overlap", minutes: -diff };
  if (diff >= MIN_GAP) return { kind: "gap", minutes: diff };
  return null;
}

export function formFromEvent(event: DayPlanEvent): DayPlanForm {
  return { editingId: event.id, title: event.title, time: event.time, durationMin: event.durationMin };
}

export function canSaveEvent(form: DayPlanForm) {
  return Boolean(form.title.trim() && form.time);
}

/** Hermes не має crypto.randomUUID — запасний формат, як у вебі. */
export function newEventId() {
  return `day-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function saveEvent(events: DayPlanEvent[], form: DayPlanForm, id = newEventId()) {
  const payload = { title: form.title.trim(), time: form.time, durationMin: form.durationMin };
  const next = form.editingId
    ? events.map((e) => (e.id === form.editingId ? { ...e, ...payload } : e))
    : [...events, { id, ...payload }];
  return sortDayPlanEvents(next);
}

export function removeEvent(events: DayPlanEvent[], id: string) {
  return events.filter((e) => e.id !== id);
}

/** Куди стане перетягнута картка: усі рядки однакової висоти `step`. */
export function dropIndex(from: number, offset: number, step: number, count: number) {
  "worklet";
  return Math.min(count - 1, Math.max(0, from + Math.round(offset / step)));
}
