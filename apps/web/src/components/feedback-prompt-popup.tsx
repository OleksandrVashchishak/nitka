"use client";

// «Як вам fata.studio?» на десктопі — салатове віконце в нижньому правому куті кабінету.
// Ті самі правила, що й картка в апці (lib/feedback-prompt.ts): 30+ днів і 8+ днів у кабінеті,
// щонайбільше 3 рази, лише до весілля (після — своя кнопка відгуку на Огляді). На мобільній
// версії сайту не показуємо. Один клік по оцінці — відгук надіслано, далі можна дописати коментар.
// Для перевірки в розробці: ?feedback-prompt=test у адресі показує віконце одразу.
import { useCallback, useEffect, useRef, useState } from "react";
import { IconClose } from "@/components/icon-close";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/auth-store";
import { submitContactMessage } from "@/lib/contact-api";
import { getMyWedding, type Wedding } from "@/lib/dashboard-api";
import {
  completePrompt,
  dismissPrompt,
  parsePromptState,
  promptForToday,
  quickFeedbackMessage,
  readyPromptState,
  recordVisit,
  todayKey,
  type FeedbackPromptState,
} from "@/lib/feedback-prompt";
import { knownWeddingDate } from "@/lib/known-wedding-date";
import { toast } from "@/lib/toast";
import "@/styles/cabinet/feedback-prompt.scss";

const STORAGE_KEY = "fata.feedback-prompt";
const DESKTOP = "(min-width: 1024px)";
const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const COMMENT_MAX = 1200;

function readState(today: string) {
  try {
    if (process.env.NODE_ENV !== "production" && window.location.search.includes("feedback-prompt=test")) {
      return readyPromptState(today);
    }
    return parsePromptState(window.localStorage.getItem(STORAGE_KEY), today);
  } catch {
    return parsePromptState(null, today);
  }
}

function writeState(state: FeedbackPromptState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* приватний режим — не критично */
  }
}

/** Весілля ще попереду (або дата не обрана). */
function beforeWedding(wedding: Pick<Wedding, "date" | "dateUndecided"> | null) {
  const date = wedding ? knownWeddingDate(wedding) : null;
  return !date || new Date(date).getTime() >= new Date(todayKey()).getTime();
}

export function FeedbackPromptPopup() {
  const user = useAuthStore((s) => s.user);
  const [visible, setVisible] = useState(false);
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [rated, setRated] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const state = useRef<FeedbackPromptState | null>(null);

  const save = useCallback((next: FeedbackPromptState) => {
    state.current = next;
    writeState(next);
  }, []);

  const check = useCallback(async () => {
    const today = todayKey();
    const visited = recordVisit(state.current ?? readState(today), today);
    save(visited);
    // Не показуємо там, де віконця не видно: показ рахується як одне з трьох питань.
    if (!window.matchMedia(DESKTOP).matches) return;
    const data = await getMyWedding().catch(() => null);
    if (!beforeWedding(data)) return;
    const result = promptForToday(visited, today);
    save(result.state);
    setWedding(data);
    setVisible(result.visible);
  }, [save]);

  useEffect(() => {
    void check();
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  async function send(message: string) {
    setBusy(true);
    try {
      await submitContactMessage({
        name: wedding?.partnerOneName?.trim() || user?.name?.trim() || "",
        email: user?.email?.trim() || "",
        message,
      });
      return true;
    } catch (error) {
      toast.error("Не вдалося надіслати", error instanceof Error ? error.message : undefined);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function rate(value: number) {
    if (busy) return;
    setRating(value);
    if (await send(quickFeedbackMessage(value, "", "web"))) {
      setRated(true);
      if (state.current) save(completePrompt(state.current));
    } else {
      setRating(null);
    }
  }

  async function sendComment() {
    if (busy || rating === null || !comment.trim()) return;
    if (await send(quickFeedbackMessage(rating, comment, "web"))) {
      toast.success("Дякуємо за відгук", "Він допоможе нам стати кращими");
      setVisible(false);
    }
  }

  function close() {
    if (!rated && state.current) save(dismissPrompt(state.current, todayKey()));
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <section className="feedback-prompt" aria-label="Відгук про fata.studio">
      <div className="feedback-prompt__head">
        <div>
          <h2 className="feedback-prompt__title">{rated ? "Дякуємо! Що б ви покращили?" : "Як вам fata.studio?"}</h2>
          <p className="feedback-prompt__hint">
            {rated ? "Необов'язково, але дуже допоможе" : "Оцініть від 1 до 10 — один клік"}
          </p>
        </div>
        <button
          type="button"
          className="feedback-prompt__close"
          aria-label={rated ? "Закрити" : "Не зараз"}
          disabled={busy}
          onClick={close}
        >
          <IconClose size={16} />
        </button>
      </div>

      {rated ? (
        <>
          <textarea
            className="feedback-prompt__comment"
            placeholder="Що заважає або чого бракує"
            value={comment}
            maxLength={COMMENT_MAX}
            disabled={busy}
            autoFocus
            onChange={(e) => setComment(e.target.value)}
          />
          <Button
            type="button"
            tone="ink"
            size="s"
            loading={busy}
            disabled={!comment.trim()}
            onClick={() => void sendComment()}
          >
            Надіслати
          </Button>
        </>
      ) : (
        <div>
          <div className="feedback-prompt__ratings" role="radiogroup" aria-label="Оцінка fata.studio">
            {RATINGS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                className={`feedback-prompt__rating${rating === value ? " is-active" : ""}`}
                disabled={busy}
                onClick={() => void rate(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="feedback-prompt__scale">
            <span>Зовсім ні</span>
            <span>Дуже подобається</span>
          </div>
        </div>
      )}
    </section>
  );
}
