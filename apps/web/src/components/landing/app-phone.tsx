"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CabinetNavIcon } from "@/components/cabinet-nav-icons";
import "@/styles/landing/app-phone.scss";

gsap.registerPlugin(ScrollTrigger);

/*
 * Телефон-мокап з екранами апки для лендингу. Екрани зібрані з тих самих
 * токенів, що й кабінет (cabinet.scss) та мобільна апка (theme/*): кольори,
 * шрифти, розміри рядків, таб-бар з CabinetNavIcon.
 *
 * Сценарій (animated): Огляд → тап по задачі, галочка, прогрес росте →
 * Гості, «Прийдуть» росте, гість стає «Прийде» → Бюджет, «Витрачено»
 * докручується → знову Огляд. По колу, лише коли телефон у кадрі.
 */

const TABS = [
  { id: "overview", label: "Огляд", icon: "overview" },
  { id: "tasks", label: "Завдання", icon: "tasks" },
  { id: "guests", label: "Гості", icon: "guests" },
  { id: "budget", label: "Бюджет", icon: "budget" },
] as const;

const TASKS: { title: string; tag: string; tone: string; date?: string; overdue?: true; who?: Side }[] = [
  { title: "Обрати ведучого", tag: "Підрядники", tone: "is-lilac", date: "15.12.2026", overdue: true, who: "partner" },
  { title: "Дегустація меню", tag: "Банкет", tone: "is-grey", date: "24.12.2026", who: "both" },
  { title: "Замовити обручки", tag: "Інше", tone: "is-lilac", date: "06.01.2027", who: "owner" },
  { title: "Обрати флористику та декор", tag: "Декор", tone: "is-peach", date: "31.01.2027" },
  { title: "Надіслати запрошення гостям", tag: "Поліграфія", tone: "is-peach", date: "15.02.2027" },
];

/* Дані — як у локальному демо-акаунті апки (apps/api/prisma/seed.ts). */
type GuestTone = "yes" | "no" | "maybe" | "none";
type Side = "both" | "owner" | "partner";

const GUESTS: { name: string; tone: GuestTone; side: Side; target?: true }[] = [
  { name: "Вікторія й Роман", tone: "yes", side: "both" },
  { name: "Сусідка Оксана", tone: "none", side: "both", target: true },
  { name: "Хрещені", tone: "yes", side: "both" },
  { name: "Колеги з офісу", tone: "maybe", side: "both" },
  { name: "Друзі з університету", tone: "none", side: "both" },
  { name: "Дідусь Іван", tone: "yes", side: "partner" },
  { name: "Бабуся Галина", tone: "yes", side: "owner" },
  { name: "Олег Савчук", tone: "none", side: "partner" },
  { name: "Дмитро Лисенко", tone: "no", side: "partner" },
  { name: "Сергій Ткачук", tone: "yes", side: "partner" },
  { name: "Андрій Петренко", tone: "yes", side: "partner" },
  { name: "Катерина Бондар", tone: "none", side: "owner" },
];

const STATUS_LABEL = { yes: "Прийде", no: "Відмова", maybe: "Можливо прийде" } as const;

const EXPENSES: { title: string; category: string; payer: Side | "none"; amount: number; paid: boolean; target?: true }[] = [
  { title: "Ведучий Марко", category: "Підрядники", payer: "both", amount: 25_000, paid: false, target: true },
  { title: "Студія Світло", category: "Підрядники", payer: "both", amount: 42_000, paid: false },
  { title: "Резерв", category: "Інше", payer: "none", amount: 30_000, paid: false },
  { title: "Трансфер гостей", category: "Транспорт", payer: "owner", amount: 18_000, paid: true },
];

const BUDGET = { total: 453_000, spent: 98_000 };
const PAY = EXPENSES[0].amount;

const START = { done: 3, total: 10 };
const END = { done: 4 };

/** Гривня в апці: «453 000 ₴» (formatMoney) */
const uah = (n: number) => `${Math.round(n).toLocaleString("uk-UA")} ₴`;
const pct = (done: number) => Math.round((done / START.total) * 100);

function StatusBar() {
  return (
    <div className="apd-status" aria-hidden>
      <span className="apd-status-time">9:41</span>
      <span className="apd-island" />
      <span className="apd-status-icons">
        <svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="6" rx="1" />
          <rect x="10" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="15" y="0" width="3" height="11" rx="1" />
        </svg>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.2A10 10 0 0 0 8 .5 10 10 0 0 0 .8 3.4L2 4.6a8.3 8.3 0 0 1 6-2.4Zm0 3.3c1.4 0 2.6.5 3.6 1.4l1.2-1.2A6.7 6.7 0 0 0 8 3.8a6.7 6.7 0 0 0-4.8 1.9l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Zm0 3.3c-.6 0-1.1.2-1.5.6L8 11l1.5-1.6c-.4-.4-.9-.6-1.5-.6Z" />
        </svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="19" height="8" rx="2" fill="currentColor" />
          <path d="M24 4v4c.8-.3 1.3-1.1 1.3-2S24.8 4.3 24 4Z" fill="currentColor" opacity="0.4" />
        </svg>
      </span>
    </div>
  );
}

/** ui/checkbox.tsx: коло 24, рамка #d2d2d2; відмічене — лайм з темною галочкою */
function Check() {
  return (
    <span className="apd-check" aria-hidden>
      <svg viewBox="0 0 12 12" fill="none">
        <path d="M2.4 6.2 4.9 8.7 9.6 3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** components/overview/pre-wedding-overview.tsx (демо-акаунт upcoming@test.local) */
function OverviewScreen() {
  const p = pct(START.done);
  return (
    <section className="apd-screen apd-screen--overview" data-screen="overview">
      <div className="apd-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="apd-logo" src="/landing/logo-dark.svg" alt="" width={130} height={27} />
        <span className="apd-bell" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M12 3a6 6 0 0 0-6 6v3.6L4.6 15.4c-.3.6.1 1.3.8 1.3h13.2c.7 0 1.1-.7.8-1.3L18 12.6V9a6 6 0 0 0-6-6Z" />
            <path d="M9.5 19.5a2.6 2.6 0 0 0 5 0" />
          </svg>
          <i>5</i>
        </span>
      </div>
      <h3 className="apd-hello">Привіт, Олена!</h3>
      <p className="apd-hello-sub">
        Ви з Тарасом одружуєтесь через <strong>150 днів</strong>.
      </p>

      <div className="apd-progress">
        <div className="apd-progress-head">
          <p className="apd-progress-title">
            <b data-pct>{p}%</b> <span>готовність весілля</span>
          </p>
          <span className="apd-progress-ratio" data-ratio>
            {START.done}/{START.total}
          </span>
        </div>
        <div className="apd-progress-bar">
          <span data-bar style={{ width: `${p}%` }} />
        </div>
        <div className="apd-progress-meta">
          <span data-done>{START.done} виконано</span>
          <span data-left>{START.total - START.done} залишилось</span>
        </div>
      </div>

      <div className="apd-stats">
        <p>
          <b>$11 268</b>
          <span>Витрат</span>
        </p>
        <p>
          <b>3/6</b>
          <span>Підрядників</span>
        </p>
        <p>
          <b>15</b>
          <span className="is-small">Гостей внесено</span>
        </p>
      </div>

      <div className="apd-tasks-head">
        <h4 className="apd-h">Завдання</h4>
        <span className="apd-link">Переглянути всі</span>
      </div>
      <ul className="apd-tasks">
        {TASKS.map((task, i) => (
          <li key={task.title} className="apd-task" data-task={i === 0 ? "target" : undefined}>
            <Check />
            <span className="apd-task-main">
              <span className="apd-task-line">
                <span className="apd-task-title">{task.title}</span>
                {task.who ? <Avatars side={task.who} /> : null}
                <MoreIcon />
              </span>
              <span className="apd-task-meta">
                <span className={`apd-tag ${task.tone}`}>{task.tag}</span>
                {task.date ? (
                  <span className={`apd-task-date${task.overdue ? " is-overdue" : ""}`}>{task.date}</span>
                ) : null}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── іконки з apps/mobile/src/icons/list-icons.tsx ── */
function MoreIcon() {
  return (
    <svg className="apd-more" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="10" cy="10" r="0.8" />
      <circle cx="15.83" cy="10" r="0.8" />
      <circle cx="4.17" cy="10" r="0.8" />
    </svg>
  );
}

function RsvpIcon({ tone }: { tone: Exclude<GuestTone, "none"> }) {
  if (tone === "yes")
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
        <path fill="currentColor" d="M6.2 11.4 2.8 8l1.1-1.1 2.3 2.3 5-5L12.3 5z" />
      </svg>
    );
  if (tone === "no")
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
        <path fill="currentColor" d="M4.2 3.1 3.1 4.2 6.9 8l-3.8 3.8 1.1 1.1L8 9.1l3.8 3.8 1.1-1.1L9.1 8l3.8-3.8-1.1-1.1L8 6.9 4.2 3.1z" />
      </svg>
    );
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.2 6.2a1.8 1.8 0 1 1 2.5 1.6c-.5.3-.9.7-.9 1.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="0.9" fill="currentColor" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** ResponsibleAvatar / ResponsibleAvatarDuo: О — наречена (olive), Т — наречений (lavender) */
function Avatars({ side }: { side: Side | "none" }) {
  if (side === "none") return <span className="apd-ava is-none">—</span>;
  if (side === "both")
    return (
      <span className="apd-ava-duo">
        <span className="apd-ava is-owner">О</span>
        <span className="apd-ava is-partner">Т</span>
      </span>
    );
  return <span className={`apd-ava is-${side}`}>{side === "owner" ? "О" : "Т"}</span>;
}

/** PageHeader + кнопки пошуку й додавання, як на вкладках апки */
function ScreenHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="apd-head">
      <h3 className="apd-title">{title}</h3>
      <span className="apd-head-actions">
        {children}
        <span className="apd-round is-glass" aria-hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
        </span>
        <span className="apd-round is-dark" aria-hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </span>
    </div>
  );
}

/** list-controls.tsx: «Фільтри» + сортування */
function ListControls({ sort }: { sort: string }) {
  return (
    <div className="apd-controls" aria-hidden>
      <span className="apd-select is-filters">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        </svg>
        Фільтри
      </span>
      <span className="apd-select is-sort">
        {sort}
        <Chevron />
      </span>
    </div>
  );
}

function GuestStatus({ tone }: { tone: GuestTone }) {
  if (tone === "none") return null;
  return (
    <span className={`apd-guest-status is-${tone}`}>
      <RsvpIcon tone={tone} />
      {STATUS_LABEL[tone]}
    </span>
  );
}

function GuestsScreen() {
  return (
    <section className="apd-screen apd-screen--guests" data-screen="guests">
      <ScreenHeader title={`Гості (${GUESTS.length + 3})`} />
      <ListControls sort="Недавно додані" />
      <ul className="apd-rows">
        {GUESTS.map((g) => (
          <li
            key={g.name}
            className={`apd-guest${g.tone === "yes" ? " is-yes" : ""}`}
            data-guest={g.target ? "target" : undefined}
          >
            <span className="apd-guest-name">{g.name}</span>
            <span className="apd-guest-meta">
              <span className="apd-guest-slot" data-guest-status>
                <GuestStatus tone={g.tone} />
              </span>
              <Avatars side={g.side} />
              <MoreIcon />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BudgetScreen() {
  return (
    <section className="apd-screen apd-screen--budget" data-screen="budget">
      <ScreenHeader title="Бюджет">
        <span className="apd-select is-currency" aria-hidden>
          UAH
          <Chevron />
        </span>
      </ScreenHeader>
      <ListControls sort="Недавно додані зверху" />
      <div className="apd-budget-stats">
        <p>
          <b>{uah(BUDGET.total)}</b>
          <span>Поточна вартість весілля</span>
        </p>
        <p>
          <b data-spent>{uah(BUDGET.spent)}</b>
          <span>Витрачено</span>
        </p>
        <p>
          <b data-left-pay>{uah(BUDGET.total - BUDGET.spent)}</b>
          <span>Ще до сплати заплановано</span>
        </p>
      </div>
      <ul className="apd-rows">
        {EXPENSES.map((e) => (
          <li key={e.title} className="apd-expense" data-expense={e.target ? "target" : undefined}>
            <span className="apd-expense-head">
              <span className="apd-expense-title">{e.title}</span>
              <MoreIcon />
            </span>
            <span className="apd-expense-meta">
              <Avatars side={e.payer} />
              <span className="apd-expense-cat">{e.category}</span>
            </span>
            <span className="apd-expense-rule" />
            <span className="apd-expense-foot">
              <span className={`apd-pay${e.paid ? " is-paid" : ""}`} data-expense-tag>
                {e.paid ? "Сплачено" : "Заплановано"}
              </span>
              <span className="apd-expense-amount">{uah(e.amount)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TabBar() {
  return (
    <nav className="apd-tabbar" aria-hidden>
      {TABS.map((tab, i) => (
        <span key={tab.id} className={`apd-tab${i === 0 ? " is-active" : ""}`} data-tab={tab.id}>
          <CabinetNavIcon name={tab.icon} size={24} />
          <span>{tab.label}</span>
        </span>
      ))}
      <span className="apd-tab">
        <CabinetNavIcon name="more" size={24} />
        <span>Ще</span>
      </span>
    </nav>
  );
}

function useAppPhoneScenario(root: React.RefObject<HTMLDivElement | null>, animated: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || !animated) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
      const screens = {
        overview: q("[data-screen=overview]"),
        guests: q("[data-screen=guests]"),
        budget: q("[data-screen=budget]"),
      };
      const tabs = el.querySelectorAll<HTMLElement>("[data-tab]");
      const tap = q(".apd-tap");
      const task = q("[data-task=target]");
      const bar = q("[data-bar]");
      const pctEl = q("[data-pct]");
      const ratio = q("[data-ratio]");
      const doneEl = q("[data-done]");
      const leftEl = q("[data-left]");
      const guest = q("[data-guest=target]");
      const guestSlot = guest.querySelector<HTMLElement>("[data-guest-status]")!;
      const spentEl = q("[data-spent]");
      const leftPayEl = q("[data-left-pay]");
      const expense = q("[data-expense=target]");
      const expenseTag = expense.querySelector<HTMLElement>("[data-expense-tag]")!;
      const screen = q(".apd-screen-area");

      const setTab = (id: string) =>
        tabs.forEach((t) => t.classList.toggle("is-active", t.dataset.tab === id));

      const setProgress = (done: number) => {
        const p = pct(done);
        pctEl.textContent = `${p}%`;
        ratio.textContent = `${done}/${START.total}`;
        doneEl.textContent = `${done} виконано`;
        leftEl.textContent = `${START.total - done} залишилось`;
      };

      const guestYesHtml = el.querySelector(".apd-guest.is-yes [data-guest-status]")!.innerHTML;
      const setGuest = (yes: boolean) => {
        guest.classList.toggle("is-yes", yes);
        guestSlot.innerHTML = yes ? guestYesHtml : "";
      };

      const setExpense = (paid: boolean) => {
        expenseTag.classList.toggle("is-paid", paid);
        expenseTag.textContent = paid ? "Сплачено" : "Заплановано";
      };

      const reset = () => {
        task.classList.remove("is-done");
        setProgress(START.done);
        gsap.set(bar, { width: `${pct(START.done)}%` });
        setGuest(false);
        setExpense(false);
        spentEl.textContent = uah(BUDGET.spent);
        leftPayEl.textContent = uah(BUDGET.total - BUDGET.spent);
        setTab("overview");
      };

      // Точка дотику: центр елемента відносно екрана телефона
      const tapAt = (target: HTMLElement, dx = 0) => {
        const a = target.getBoundingClientRect();
        const b = screen.getBoundingClientRect();
        const k = b.width / screen.offsetWidth || 1;
        return {
          x: (a.left - b.left + a.width / 2) / k + dx,
          y: (a.top - b.top + a.height / 2) / k,
        };
      };

      const tapTween = (tl: gsap.core.Timeline, target: () => HTMLElement, at: string | number, dx?: number) => {
        tl.set(tap, { x: () => tapAt(target(), dx).x, y: () => tapAt(target(), dx).y, scale: 0.6, opacity: 0 }, at)
          .to(tap, { opacity: 1, scale: 1, duration: 0.18, ease: "power2.out" })
          .to(tap, { scale: 0.82, duration: 0.12, ease: "power2.in" })
          .to(tap, { opacity: 0, scale: 1.25, duration: 0.3, ease: "power2.out" });
      };

      const show = (tl: gsap.core.Timeline, from: HTMLElement, to: HTMLElement, at: string | number) =>
        tl
          .fromTo(
            from,
            { opacity: 1, y: 0 },
            { opacity: 0, y: -10, duration: 0.32, ease: "power2.in", immediateRender: false },
            at,
          )
          .fromTo(to, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", immediateRender: false }, ">-0.05");

      gsap.set([screens.guests, screens.budget], { opacity: 0 });
      gsap.set(tap, { opacity: 0 });

      const counter = { spent: BUDGET.spent };
      const tl = gsap.timeline({ repeat: -1, paused: true, onRepeat: reset, delay: 0.6 });

      // 1. Огляд: тап по задачі → галочка → прогрес росте
      tl.addLabel("task", 1.4);
      tapTween(tl, () => task.querySelector(".apd-check")!, "task");
      tl.call(() => task.classList.add("is-done"), undefined, "task+=0.28")
        .to(bar, { width: `${pct(END.done)}%`, duration: 0.9, ease: "power3.out" }, "task+=0.45")
        .call(() => setProgress(END.done), undefined, "task+=0.5");

      // 2. Гості: гість відповів — «✓ Прийде», рядок стає лаймовим
      tl.addLabel("guests", "task+=2.6");
      tapTween(tl, () => tabs[2], "guests");
      tl.call(() => setTab("guests"), undefined, "guests+=0.25");
      show(tl, screens.overview, screens.guests, "guests+=0.3");
      tl.addLabel("rsvp", "guests+=1.6")
        .call(() => setGuest(true), undefined, "rsvp")
        .fromTo(guest, { scale: 1 }, { scale: 1.025, duration: 0.18, yoyo: true, repeat: 1, ease: "power1.inOut" }, "rsvp");

      // 3. Бюджет: витрату сплачено → «Витрачено» докручується (AnimatedNumber в апці)
      tl.addLabel("budget", "rsvp+=2");
      tapTween(tl, () => tabs[3], "budget");
      tl.call(() => setTab("budget"), undefined, "budget+=0.25");
      show(tl, screens.guests, screens.budget, "budget+=0.3");
      tl.addLabel("pay", "budget+=1.5");
      tapTween(tl, () => expenseTag, "pay");
      tl.call(() => setExpense(true), undefined, "pay+=0.28").fromTo(
        counter,
        { spent: BUDGET.spent },
        {
          spent: BUDGET.spent + PAY,
          duration: 1.2,
          ease: "power2.out",
          onUpdate: () => {
            spentEl.textContent = uah(counter.spent);
            leftPayEl.textContent = uah(BUDGET.total - counter.spent);
          },
        },
        "pay+=0.35",
      );

      // 4. Назад на Огляд
      tl.addLabel("back", "pay+=2.8");
      tapTween(tl, () => tabs[0], "back");
      tl.call(() => setTab("overview"), undefined, "back+=0.25");
      show(tl, screens.budget, screens.overview, "back+=0.3");
      tl.to({}, { duration: 1.4 });

      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => (self.isActive ? tl.play() : tl.pause()),
      });
    }, el);

    return () => ctx.revert();
  }, [root, animated]);
}

export function AppPhone({
  animated = false,
  className,
}: {
  /** Програвати сценарій Огляд → Гості → Бюджет по колу */
  animated?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useAppPhoneScenario(ref, animated);

  return (
    <div
      ref={ref}
      className={["apd", className].filter(Boolean).join(" ")}
      role="img"
      aria-label="Застосунок fata.studio на телефоні: огляд підготовки, гості та бюджет"
    >
      <div className="apd-device">
        <span className="apd-btn apd-btn--action" />
        <span className="apd-btn apd-btn--up" />
        <span className="apd-btn apd-btn--down" />
        <span className="apd-btn apd-btn--power" />
        <div className="apd-bezel">
          <div className="apd-screen-area">
            <StatusBar />
            <div className="apd-screens">
              <OverviewScreen />
              <GuestsScreen />
              <BudgetScreen />
            </div>
            <TabBar />
            <span className="apd-home" />
            <span className="apd-tap" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
}
