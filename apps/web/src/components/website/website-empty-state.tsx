"use client";

import Image from "next/image";

type Props = {
  creating: boolean;
  onCreate: () => void;
};

export function WebsiteEmptyState({ creating, onCreate }: Props) {
  return (
    <section className="ws-empty" aria-labelledby="ws-empty-title">
      <div className="ws-empty__art" aria-hidden>
        <Image
          src="/cabinet/empty/website.webp"
          alt=""
          width={1230}
          height={753}
          sizes="420px"
          className="ws-empty__art-img"
          priority
        />
      </div>

      <h2 id="ws-empty-title" className="ws-empty__title">
        Створимо ваш сайт-запрошення?
      </h2>
      <p className="ws-empty__text">
        Створи тут запрошення — живий сайт для твого свята.
      </p>
      <div className="ws-empty__cta">
        <button
          type="button"
          className="ws-btn ws-btn--empty"
          disabled={creating}
          onClick={onCreate}
        >
          {creating ? "Створюємо…" : "Створити сайт"}
        </button>
      </div>
    </section>
  );
}
