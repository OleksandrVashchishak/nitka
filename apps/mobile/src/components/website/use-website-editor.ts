// Стан редактора й автозбереження (450 мс, як у вебі). Запити йдуть по черзі,
// незбережене дописується, коли екран закривають.
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { joinNames, splitHeadline } from "@/components/website/editor";
import { haptics } from "@/lib/haptics";
import { normalizeWebsiteContent } from "@/lib/normalize-website-content";
import {
  getMyWebsite,
  upsertMyWebsite,
  type WebsiteContent,
  type WebsiteCustomDesign,
  type WeddingWebsite,
} from "@/lib/website-api";

export type AutosaveState = "saved" | "saving" | "error";
type Patch = Parameters<typeof upsertMyWebsite>[0];

const DELAY = 450;

/** Редактор можна відкрити й без дашборда: тоді сайт створюється тут, як у вебі. */
async function openSite() {
  const res = await getMyWebsite();
  const next =
    res.site ??
    (await upsertMyWebsite({
      slug: res.suggestedSlug,
      templateId: res.templates[0]?.id ?? "classic-white",
      published: false,
      content: res.defaults,
    }));
  return { next, normalized: normalizeWebsiteContent(next.content, res.defaults) };
}

export function useWebsiteEditor() {
  const client = useQueryClient();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [site, setSite] = useState<WeddingWebsite | null>(null);
  const [content, setContent] = useState<WebsiteContent | null>(null);
  const [slug, setSlug] = useState("");
  const [names, setNames] = useState<[string, string]>(["", ""]);
  const [templateId, setTemplateId] = useState("classic-white");
  const [autosave, setAutosave] = useState<AutosaveState>("saved");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Patch>({});
  const chain = useRef<Promise<void>>(Promise.resolve());

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    openSite()
      .then(({ next, normalized }) => {
        setSite(next);
        setContent(normalized);
        setSlug(next.slug);
        setTemplateId(next.templateId);
        const [bride, groom] = splitHeadline(
          normalized.headline || `${next.wedding.partnerOneName} та ${next.wedding.partnerTwoName}`,
        );
        setNames([bride || next.wedding.partnerOneName, groom || next.wedding.partnerTwoName]);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Не вдалось відкрити редактор"))
      .finally(() => setLoading(false));
  }, [attempt]);

  function retry() {
    setLoading(true);
    setError(null);
    setAttempt((n) => n + 1);
  }

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    chain.current = chain.current.then(async () => {
      const payload = pending.current;
      if (!Object.keys(payload).length) return;
      pending.current = {};
      try {
        const updated = await upsertMyWebsite(payload);
        setSite(updated);
        // Поки йшов запит, могли друкувати далі — не затираємо правки старою відповіддю.
        const newer = timer.current !== null || Object.keys(pending.current).length > 0;
        if (!newer) {
          if (payload.slug) setSlug(updated.slug);
          setContent(normalizeWebsiteContent(updated.content));
        }
        setAutosave(newer ? "saving" : "saved");
      } catch {
        pending.current = { ...payload, ...pending.current };
        setAutosave("error");
        haptics.error();
      }
    });
    return chain.current;
  }, []);

  useEffect(
    () => () => {
      void flush().then(() => client.invalidateQueries({ queryKey: ["website"] }));
    },
    [client, flush],
  );

  function queue(patch: Patch) {
    pending.current = { ...pending.current, ...patch };
    setAutosave("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), DELAY);
  }

  function changeContent(next: WebsiteContent) {
    setContent(next);
    queue({ content: next });
  }

  async function setPublished(published: boolean) {
    setBusy(true);
    try {
      await flush();
      const updated = await upsertMyWebsite(
        published
          ? { published, templateId, slug: slug.replace(/-+$/, "") || undefined, content: content ?? undefined }
          : { published },
      );
      setSite(updated);
      setSlug(updated.slug);
      setAutosave("saved");
      haptics.success();
    } catch {
      haptics.error(); // тост помилки показує client-api
    } finally {
      setBusy(false);
    }
  }

  /** «Кастомний дизайн» — не тема: вибір і заявку пам'ятаємо в контенті сайту. */
  function changeCustomDesign(partial: Partial<WebsiteCustomDesign>) {
    if (!content) return;
    const current = content.customDesign ?? { chosen: false, requestedAt: "" };
    changeContent({ ...content, customDesign: { ...current, ...partial } });
  }

  function changeTemplate(id: string) {
    setTemplateId(id);
    queue({ templateId: id });
  }

  function changeNames(bride: string, groom: string) {
    setNames([bride, groom]);
    if (content) changeContent({ ...content, headline: joinNames(bride, groom) });
  }

  function changeSlug(value: string) {
    setSlug(value);
    const clean = value.replace(/-+$/, "");
    if (clean.length >= 2) queue({ slug: clean });
  }

  return {
    loading, error, retry, site, content, slug, names, templateId, autosave, busy,
    changeContent, changeCustomDesign, changeTemplate, changeNames, changeSlug, setPublished,
  };
}
