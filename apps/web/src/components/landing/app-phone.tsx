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

const TASKS = [
  { title: "Забронювати фотографа", tag: "Підрядники", tone: "is-pink" },
  { title: "Підготовка запрошень", tag: "Гості", tone: "is-green", date: "01.10" },
  { title: "Вибір місця проведення", tag: "Локація", tone: "is-blue" },
  { title: "Дегустація меню", tag: "Банкет", tone: "is-lilac" },
  { title: "Обрати музикантів", tag: "Підрядники", tone: "is-pink" },
];

const GUESTS = [
  { name: "Олена Ковальчук", status: "yes" },
  { name: "Андрій та Марта", status: "yes" },
  { name: "Віра Мельник", status: "pending", target: true },
  { name: "Тарас Бондар", status: "maybe" },
  { name: "Ірина Шевчук", status: "yes" },
  { name: "Дмитро Литвин", status: "pending" },
  { name: "Софія Гнатюк", status: "no" },
] as const;

const STATUS_LABEL = {
  yes: "Прийде",
  no: "Відмова",
  maybe: "Можливо прийде",
  pending: "Ще не відповіли",
} as const;

const EXPENSES = [
  { name: "Фотограф", amount: "32 000", paid: false, target: true },
  { name: "Ресторан, аванс", amount: "120 000", paid: true },
  { name: "Сукня", amount: "48 500", paid: true },
  { name: "Флористика", amount: "27 000", paid: false },
  { name: "Ведучий", amount: "25 000", paid: true },
];

const START = { done: 19, total: 50, yes: 31, spent: 286_400 };
const END = { done: 20, yes: 32, spent: 318_400 };

const money = (n: number) => `₴${Math.round(n).toLocaleString("uk-UA")}`;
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

function Check() {
  return (
    <span className="apd-check" aria-hidden>
      <svg viewBox="0 0 16 16" fill="none">
        <path d="M3.5 8.4 6.6 11.4 12.5 4.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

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
          <i>3</i>
        </span>
      </div>
      <h3 className="apd-hello">Привіт!</h3>
      <p className="apd-hello-sub">
        Ви з Романом одружуєтесь через <strong>147 днів</strong>.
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
          <b>{money(START.spent)}</b>
          <span>Витрат</span>
        </p>
        <p>
          <b>7/10</b>
          <span>Підрядників</span>
        </p>
        <p>
          <b>56</b>
          <span>Гостей внесено</span>
        </p>
      </div>

      <h4 className="apd-h">Завдання</h4>
      <ul className="apd-tasks">
        {TASKS.map((task, i) => (
          <li key={task.title} className="apd-task" data-task={i === 0 ? "target" : undefined}>
            <Check />
            <span className="apd-task-main">
              <span className="apd-task-title">{task.title}</span>
              <span className="apd-task-meta">
                <span className={`apd-tag ${task.tone}`}>{task.tag}</span>
                {task.date ? <span className="apd-task-date">{task.date}</span> : null}
              </span>
            </span>
            <span className="apd-avatar">Р</span>
            <span className="apd-dots" aria-hidden>
              •••
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ScreenHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="apd-head">
      <h3 className="apd-title">{title}</h3>
      <span className="apd-head-actions">
        {children}
        <span className="apd-round is-glass" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
        </span>
        <span className="apd-round is-dark" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </span>
    </div>
  );
}

function GuestsScreen() {
  return (
    <section className="apd-screen apd-screen--guests" data-screen="guests">
      <ScreenHeader title="Гості (56)" />
      <div className="apd-chips">
        <span className="apd-chip">Всі 56</span>
        <span className="apd-chip is-active">
          Прийдуть <b data-yes>{START.yes}</b>
        </span>
        <span className="apd-chip">Відмовили 4</span>
      </div>
      <ul className="apd-rows">
        {GUESTS.map((g) => (
          <li
            key={g.name}
            className={`apd-guest${g.status === "yes" ? " is-yes" : ""}`}
            data-guest={"target" in g ? "target" : undefined}
          >
            <span className="apd-guest-name">{g.name}</span>
            <span className={`apd-guest-status is-${g.status}`} data-guest-status>
              {STATUS_LABEL[g.status]}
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
        <span className="apd-currency" aria-hidden>
          ₴ UAH
        </span>
      </ScreenHeader>
      <div className="apd-budget-stats">
        <p>
          <b>₴512 000</b>
          <span>Поточна вартість весілля</span>
        </p>
        <p>
          <b data-spent>{money(START.spent)}</b>
          <span>Витрачено</span>
        </p>
        <p>
          <b data-left-pay>{money(512_000 - START.spent)}</b>
          <span>Ще до сплати заплановано</span>
        </p>
      </div>
      <ul className="apd-rows">
        {EXPENSES.map((e) => (
          <li key={e.name} className="apd-expense" data-expense={e.target ? "target" : undefined}>
            <span className="apd-expense-main">
              <span className="apd-expense-name">{e.name}</span>
              <span className={`apd-tag ${e.paid ? "is-green" : "is-orange"}`} data-expense-tag>
                {e.paid ? "Сплачено" : "Заплановано"}
              </span>
            </span>
            <span className="apd-expense-amount">₴{e.amount}</span>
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
      const yesEl = q("[data-yes]");
      const guest = q("[data-guest=target]");
      const guestStatus = guest.querySelector<HTMLElement>("[data-guest-status]")!;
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

      const setGuest = (yes: boolean) => {
        guest.classList.toggle("is-yes", yes);
        guestStatus.className = `apd-guest-status is-${yes ? "yes" : "pending"}`;
        guestStatus.textContent = STATUS_LABEL[yes ? "yes" : "pending"];
        yesEl.textContent = String(yes ? END.yes : START.yes);
      };

      const setExpense = (paid: boolean) => {
        expenseTag.className = `apd-tag ${paid ? "is-green" : "is-orange"}`;
        expenseTag.textContent = paid ? "Сплачено" : "Заплановано";
      };

      const reset = () => {
        task.classList.remove("is-done");
        setProgress(START.done);
        gsap.set(bar, { width: `${pct(START.done)}%` });
        setGuest(false);
        setExpense(false);
        spentEl.textContent = money(START.spent);
        leftPayEl.textContent = money(512_000 - START.spent);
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

      const counter = { done: START.done, yes: START.yes, spent: START.spent };
      const tl = gsap.timeline({ repeat: -1, paused: true, onRepeat: reset, delay: 0.6 });

      // 1. Огляд: тап по задачі → галочка → прогрес росте
      tl.addLabel("task", 1.4);
      tapTween(tl, () => task.querySelector(".apd-check")!, "task");
      tl.call(() => task.classList.add("is-done"), undefined, "task+=0.28")
        .to(bar, { width: `${pct(END.done)}%`, duration: 0.9, ease: "power3.out" }, "task+=0.45")
        .call(() => setProgress(END.done), undefined, "task+=0.5");

      // 2. Гості: «Прийдуть» росте, гість стає «Прийде»
      tl.addLabel("guests", "task+=2.6");
      tapTween(tl, () => tabs[2], "guests");
      tl.call(() => setTab("guests"), undefined, "guests+=0.25");
      show(tl, screens.overview, screens.guests, "guests+=0.3");
      tl.addLabel("rsvp", "guests+=1.6")
        .call(() => setGuest(true), undefined, "rsvp")
        .fromTo(guest, { scale: 1 }, { scale: 1.025, duration: 0.18, yoyo: true, repeat: 1, ease: "power1.inOut" }, "rsvp")
        .fromTo(yesEl.parentElement, { scale: 1 }, { scale: 1.08, duration: 0.18, yoyo: true, repeat: 1 }, "rsvp+=0.05");

      // 3. Бюджет: витрату сплачено → «Витрачено» докручується
      tl.addLabel("budget", "rsvp+=2");
      tapTween(tl, () => tabs[3], "budget");
      tl.call(() => setTab("budget"), undefined, "budget+=0.25");
      show(tl, screens.guests, screens.budget, "budget+=0.3");
      tl.addLabel("pay", "budget+=1.5");
      tapTween(tl, () => expenseTag, "pay");
      tl.call(() => setExpense(true), undefined, "pay+=0.28").fromTo(
        counter,
        { spent: START.spent },
        {
          spent: END.spent,
          duration: 1.2,
          ease: "power2.out",
          onUpdate: () => {
            spentEl.textContent = money(counter.spent);
            leftPayEl.textContent = money(512_000 - counter.spent);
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
