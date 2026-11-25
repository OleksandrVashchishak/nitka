/* eslint-disable @next/next/no-img-element */

import type { ReactNode } from "react";
import {
  GentleCurl,
  GentleDivider,
  GentleSwash,
} from "@/components/wedding-site/gentle/gentle-flourish";
import { WsiteGenCountdown } from "@/components/wedding-site/gentle/wsite-gen-countdown";
import type { WebsiteContent, WebsiteSections } from "@/lib/website-api";

/** Демо-фото з макета Figma «Ніжний». */
const DEMO = {
  cover: "/wedding-site/gentle/cover.jpg",
  schedule: "/wedding-site/gentle/schedule.jpg",
  story: "/wedding-site/gentle/story.jpg",
  bride: "/wedding-site/gentle/bride.jpg",
  groom: "/wedding-site/gentle/groom.jpg",
  proposalLarge: "/wedding-site/gentle/proposal-large.jpg",
  proposalSmall: "/wedding-site/gentle/proposal-small.jpg",
  final: "/wedding-site/gentle/final.jpg",
} as const;

const INVITE = "Запрошуємо розділити з нами мить початку нашої сім’ї";

type DetailItem = { title: string; text: string };

type Props = {
  content: WebsiteContent;
  sections: WebsiteSections;
  bride: string;
  groom: string;
  initials: string;
  date: string;
  targetDate: Date | null;
  detailItems: DetailItem[];
  showProposal: boolean;
  compact?: boolean;
};

/** Останнє слово заголовка — рукописне (Comforter), решта — Oranienbaum капсом. */
function ScriptTitle({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  const last = words.pop() as string;
  return (
    <>
      {words.join(" ")} <span className="wsite-gen__script">{last}</span>
    </>
  );
}

/** Імена пари: «&» — рукописний. */
function CoupleNames({ names }: { names: string }) {
  const parts = names.split(/\s+(?:та|і|й|and|&|·)\s+/i);
  if (parts.length < 2) return <>{names}</>;
  return (
    <>
      {parts[0]} <span className="wsite-gen__amp">&amp;</span>{" "}
      {parts.slice(1).join(" ")}
    </>
  );
}

function Paragraphs({ text, className }: { text: string; className: string }) {
  const parts = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  return (
    <div className={className}>
      {parts.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/** Фото з «зміщеною» рамкою: рамка виглядає з-під фото праворуч-знизу або ліворуч-знизу. */
function Framed({
  src,
  className,
  flip,
}: {
  src: string;
  className: string;
  flip?: boolean;
}) {
  return (
    <div
      className={`wsite-gen-frame ${className}${
        flip ? " wsite-gen-frame--flip" : ""
      }`}
    >
      <span className="wsite-gen-frame__outline" aria-hidden />
      <img src={src} alt="" className="wsite-gen-frame__img" />
    </div>
  );
}

function Cover({
  names,
  monogram,
  initials,
  date,
  imageUrl,
  compact,
}: {
  names: string;
  monogram: string;
  initials: string;
  date: string;
  imageUrl: string;
  compact?: boolean;
}) {
  const titleBlock = (light: boolean): ReactNode => (
    <>
      <h1
        className={`wsite-gen-cover__names${
          light ? " wsite-gen-cover__names--light" : ""
        }`}
      >
        <CoupleNames names={names} />
      </h1>
      {!compact ? (
        <>
          <GentleSwash
            className={`wsite-gen-cover__swash${
              light ? " wsite-gen-cover__swash--light" : ""
            }`}
          />
          <p
            className={`wsite-gen-cover__invite${
              light ? " wsite-gen-cover__invite--light" : ""
            }`}
          >
            {INVITE}
          </p>
        </>
      ) : null}
    </>
  );

  return (
    <header
      className={`wsite-gen-cover${compact ? " wsite-gen-cover--compact" : ""}`}
    >
      <div className="wsite-gen-cover__stage">
        <div className="wsite-gen-cover__photo">
          <img src={imageUrl} alt="" className="wsite-gen-cover__img" />
          <span className="wsite-gen-cover__veil" aria-hidden />
        </div>

        {!compact ? (
          <div className="wsite-gen-cover__top">
            <span className="wsite-gen-cover__mono">{initials}</span>
            <span className="wsite-gen-cover__date">{date}</span>
          </div>
        ) : null}

        <span className="wsite-gen-cover__crest" aria-hidden>
          <span className="wsite-gen-cover__crest-text">{monogram}</span>
        </span>

        {/* Імена та підпис темні; світла копія обрізана по фото (text-on-photo у макеті) */}
        <div className="wsite-gen-cover__text">{titleBlock(false)}</div>
        <div className="wsite-gen-cover__overlay" aria-hidden>
          <div className="wsite-gen-cover__text">{titleBlock(true)}</div>
        </div>

        {!compact ? (
          <>
            <GentleCurl className="wsite-gen-cover__curl" />
            <span className="wsite-gen-cover__scroll" aria-hidden />
          </>
        ) : null}
      </div>
    </header>
  );
}

export function WsiteGentle({
  content,
  sections,
  bride,
  groom,
  initials,
  date,
  targetDate,
  detailItems,
  showProposal,
  compact,
}: Props) {
  const gallery = content.galleryImages ?? [];
  const names = content.headline?.trim() || `${bride} & ${groom}`;
  const monogram = `${bride.trim().charAt(0)}&${groom.trim().charAt(0)}`.toLowerCase();
  const coverImage = content.heroImageUrl || DEMO.cover;

  if (compact) {
    return (
      <div className="wsite-gen wsite-gen--compact">
        <Cover
          names={names}
          monogram={monogram}
          initials={initials}
          date={date}
          imageUrl={coverImage}
          compact
        />
      </div>
    );
  }

  const scheduleImage = content.coupleImageUrl || DEMO.schedule;
  const storyImage = content.storyImageUrl || DEMO.story;
  const brideImage = content.brideImageUrl || DEMO.bride;
  const groomImage = gallery[0] || DEMO.groom;
  const proposalLarge = gallery[1] || DEMO.proposalLarge;
  const proposalSmall = gallery[2] || DEMO.proposalSmall;
  const finalImage = content.heroImageUrl || DEMO.final;
  const people = [
    { name: bride, bio: content.subheadline, image: brideImage },
    { name: groom, bio: content.groomBio, image: groomImage },
  ];
  const scheduleItems = content.scheduleItems;

  return (
    <div className="wsite-gen">
      <Cover
        names={names}
        monogram={monogram}
        initials={initials}
        date={date}
        imageUrl={coverImage}
      />

      {content.timerEnabled && targetDate ? (
        <WsiteGenCountdown target={targetDate} />
      ) : null}

      {sections.schedule ? (
        <section className="wsite-gen-schedule">
          <div className="wsite-gen-schedule__head">
            <p className="wsite-gen__eyebrow">Розклад урочистостей</p>
            <h2 className="wsite-gen__title wsite-gen-schedule__title">
              <ScriptTitle text={content.scheduleTitle || "День нашого весілля"} />
            </h2>
          </div>
          <Framed src={scheduleImage} className="wsite-gen-schedule__photo" />
          {scheduleItems.length ? (
            <ol className="wsite-gen-timeline">
              {scheduleItems.map((item, index) => {
                const left = index % 2 === 0;
                return (
                  <li
                    key={`${item.title}-${index}`}
                    className={`wsite-gen-timeline__item wsite-gen-timeline__item--${
                      left ? "left" : "right"
                    }`}
                  >
                    <div className="wsite-gen-timeline__side">
                      {left ? (
                        <TimelineText item={item} index={index} />
                      ) : null}
                    </div>
                    <div className="wsite-gen-timeline__marker" aria-hidden>
                      <span
                        className={`wsite-gen-timeline__line-top${
                          index === 0 ? " wsite-gen-timeline__line--off" : ""
                        }`}
                      />
                      <span className="wsite-gen-timeline__tick">
                        <span className="wsite-gen-timeline__rule wsite-gen-timeline__rule--l" />
                        <span className="wsite-gen-timeline__dot" />
                        <span className="wsite-gen-timeline__rule wsite-gen-timeline__rule--r" />
                      </span>
                      <span
                        className={`wsite-gen-timeline__line${
                          index === scheduleItems.length - 1
                            ? " wsite-gen-timeline__line--off"
                            : ""
                        }`}
                      />
                    </div>
                    <div className="wsite-gen-timeline__side">
                      {!left ? (
                        <TimelineText item={item} index={index} />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </section>
      ) : null}

      {sections.story ? (
        <section className="wsite-gen-story">
          <div className="wsite-gen-story__left">
            <p className="wsite-gen-story__label">Історія кохання</p>
            <Framed
              src={storyImage}
              className="wsite-gen-story__photo"
              flip
            />
          </div>
          <div className="wsite-gen-story__text">
            <p className="wsite-gen__eyebrow wsite-gen-story__eyebrow">
              Історія кохання
            </p>
            <h2 className="wsite-gen__title wsite-gen-story__title">
              <ScriptTitle text={content.storyTitle || "Наша історія"} />
            </h2>
            <GentleSwash className="wsite-gen-story__swash" />
            <Paragraphs
              text={content.storyBody}
              className="wsite-gen-story__body"
            />
          </div>
        </section>
      ) : null}

      {sections.story ? (
        <section className="wsite-gen-couple">
          {people.map((person, index) => (
            <div
              key={index}
              className={`wsite-gen-couple__profile wsite-gen-couple__profile--${
                index === 0 ? "first" : "second"
              }`}
            >
              <Framed
                src={person.image}
                className="wsite-gen-couple__photo"
                flip={index === 1}
              />
              <h3 className="wsite-gen-couple__name">{person.name}</h3>
              {person.bio?.trim() ? (
                <p className="wsite-gen-couple__bio">{person.bio}</p>
              ) : null}
            </div>
          ))}
          <p className="wsite-gen-couple__amp" aria-hidden>
            &amp;
          </p>
          <GentleCurl className="wsite-gen-couple__curl" />
        </section>
      ) : null}

      {showProposal ? (
        <section className="wsite-gen-proposal">
          <img
            src={proposalLarge}
            alt=""
            className="wsite-gen-proposal__large"
          />
          <div className="wsite-gen-proposal__small">
            <img src={proposalSmall} alt="" />
          </div>
          <p className="wsite-gen__eyebrow wsite-gen-proposal__eyebrow">
            Наша мить
          </p>
          <h2 className="wsite-gen__title wsite-gen-proposal__title">
            Як відбулася <span className="wsite-gen__script">пропозиція</span>
          </h2>
          <GentleSwash className="wsite-gen-proposal__swash" />
          <Paragraphs
            text={content.proposalBody}
            className="wsite-gen-proposal__body"
          />
        </section>
      ) : null}

      {detailItems.length ? (
        <section className="wsite-gen-details">
          <h2 className="wsite-gen__title wsite-gen-details__title">
            Деталі <span className="wsite-gen__script">весілля</span>
          </h2>
          <GentleDivider className="wsite-gen__divider" />
          <ol className="wsite-gen-details__list">
            {detailItems.map((item, index) => (
              <li key={item.title} className="wsite-gen-details__item">
                <div className="wsite-gen-details__head">
                  <span className="wsite-gen-details__num" aria-hidden>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="wsite-gen-details__name">{item.title}</h3>
                </div>
                <p className="wsite-gen-details__text">{item.text}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {sections.rsvp ? (
        <section className="wsite-gen-rsvp">
          <GentleCurl className="wsite-gen-rsvp__curl wsite-gen-rsvp__curl--a" />
          <GentleCurl className="wsite-gen-rsvp__curl wsite-gen-rsvp__curl--b" />
          {content.rsvpDeadline?.trim() ? (
            <p className="wsite-gen__eyebrow wsite-gen-rsvp__eyebrow">
              До {content.rsvpDeadline.trim()}
            </p>
          ) : null}
          <h2 className="wsite-gen__title wsite-gen-rsvp__title">
            Підтвердіть вашу{" "}
            <span className="wsite-gen__script">присутність</span>
          </h2>
          <GentleDivider className="wsite-gen__divider" />
          {content.rsvpBody?.trim() ? (
            <p className="wsite-gen-rsvp__body">{content.rsvpBody}</p>
          ) : null}
        </section>
      ) : null}

      <section className="wsite-gen-final">
        <Framed src={finalImage} className="wsite-gen-final__photo" />
        <h2 className="wsite-gen__title wsite-gen-final__title">
          Дуже чекаємо вас на нашому{" "}
          <span className="wsite-gen__script">святі</span>
        </h2>
        <p className="wsite-gen-final__names">{`${bride} & ${groom}`}</p>
        <GentleSwash className="wsite-gen-final__swash" />
      </section>

      <footer className="wsite-gen-footer">
        <span>Зроблено з любовʼю у</span>
        <a href="https://fata.studio" target="_blank" rel="noreferrer">
          <img
            src="/wedding-site/logo-fata-studio.svg"
            alt="fata.studio"
            className="wsite-gen-footer__logo"
            width={159}
            height={27}
          />
        </a>
      </footer>
    </div>
  );
}

function TimelineText({
  item,
  index,
}: {
  item: { time: string; title: string; detail: string };
  index: number;
}) {
  return (
    <>
      {item.time ? <p className="wsite-gen-timeline__time">{item.time}</p> : null}
      <h3 className="wsite-gen-timeline__name">
        {item.title || `Подія ${index + 1}`}
      </h3>
      {item.detail ? (
        <p className="wsite-gen-timeline__detail">{item.detail}</p>
      ) : null}
    </>
  );
}
