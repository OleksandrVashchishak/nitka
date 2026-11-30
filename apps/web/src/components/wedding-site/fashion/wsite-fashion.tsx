/* eslint-disable @next/next/no-img-element */

import { FashionStar } from "@/components/wedding-site/fashion/fashion-star";
import { WsiteFaCountdown } from "@/components/wedding-site/fashion/wsite-fa-countdown";
import type { WebsiteContent, WebsiteSections } from "@/lib/website-api";

/** Демо-фото з макета Figma «Фешенабельний». */
const DEMO = {
  cover: "/wedding-site/fashion/cover.jpg",
  schedule: "/wedding-site/fashion/schedule.jpg",
  story: "/wedding-site/fashion/story.jpg",
  bride: "/wedding-site/fashion/julia.jpg",
  groom: "/wedding-site/fashion/oleksandr.jpg",
  proposalLarge: "/wedding-site/fashion/proposal-1.jpg",
  proposalSmall: "/wedding-site/fashion/proposal-2.jpg",
  final: "/wedding-site/fashion/final.jpg",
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

/** Останнє слово заголовка — курсивом (Playfair Italic, нижній регістр), решта — капсом. */
function ItalicTitle({ text, italicWords = 1 }: { text: string; italicWords?: number }) {
  const words = text.trim().split(/\s+/);
  if (words.length <= italicWords) return <>{text}</>;
  const tail = words.splice(words.length - italicWords).join(" ");
  return (
    <>
      {words.join(" ")} <span className="wsite-fa__it">{tail}</span>
    </>
  );
}

/** Імена пари на обкладинці й у фіналі: «&» курсивом. */
function CoupleNames({ names }: { names: string }) {
  const parts = names.split(/\s+(?:та|і|й|and|&|·)\s+/i);
  if (parts.length < 2) return <>{names}</>;
  return (
    <>
      {parts[0]} <span className="wsite-fa__it wsite-fa__amp">&amp;</span>{" "}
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

function Label({ children, double }: { children: string; double?: boolean }) {
  return (
    <p className="wsite-fa__label">
      <FashionStar className="wsite-fa__label-star" />
      <span>{children}</span>
      {double ? <FashionStar className="wsite-fa__label-star" /> : null}
    </p>
  );
}

export function WsiteFashion({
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
  const monogram = initials.replace(/\s+/g, "");
  const coverImage = content.heroImageUrl || DEMO.cover;

  const cover = (
    <header className={`wsite-fa-cover${compact ? " wsite-fa-cover--compact" : ""}`}>
      <div className="wsite-fa-cover__stage">
        {!compact ? <p className="wsite-fa-cover__mono">{monogram}</p> : null}
        <h1 className="wsite-fa-cover__names">
          <CoupleNames names={names} />
        </h1>
        <div className="wsite-fa-cover__row">
          <img src={coverImage} alt="" className="wsite-fa-cover__photo" />
          {!compact ? (
            <>
              <div className="wsite-fa-cover__side wsite-fa-cover__side--l">
                <p className="wsite-fa-cover__invite">{INVITE}</p>
                <span className="wsite-fa-cover__dot" aria-hidden />
              </div>
              <div className="wsite-fa-cover__side wsite-fa-cover__side--r">
                <p className="wsite-fa-cover__date">{date}</p>
                <span className="wsite-fa-cover__dot" aria-hidden />
              </div>
            </>
          ) : null}
        </div>
        {!compact ? <span className="wsite-fa-cover__scroll" aria-hidden /> : null}
      </div>
    </header>
  );

  if (compact) {
    return <div className="wsite-fa wsite-fa--compact">{cover}</div>;
  }

  const scheduleImage = content.coupleImageUrl || DEMO.schedule;
  const storyImage = content.storyImageUrl || DEMO.story;
  const brideImage = content.brideImageUrl || DEMO.bride;
  const groomImage = gallery[0] || DEMO.groom;
  const proposalLarge = gallery[1] || DEMO.proposalLarge;
  const proposalSmall = gallery[2] || DEMO.proposalSmall;
  const finalImage = content.heroImageUrl || DEMO.final;
  const scheduleItems = content.scheduleItems;

  return (
    <div className="wsite-fa">
      {cover}

      {content.timerEnabled && targetDate ? (
        <WsiteFaCountdown target={targetDate} />
      ) : null}

      {sections.schedule ? (
        <section className="wsite-fa-schedule">
          <div className="wsite-fa-schedule__head">
            <img
              src={scheduleImage}
              alt=""
              className="wsite-fa-schedule__photo"
            />
            <div className="wsite-fa-schedule__label">
              <Label>Розклад урочистостей</Label>
            </div>
            <h2 className="wsite-fa__title wsite-fa-schedule__title">
              <ItalicTitle text={content.scheduleTitle || "День нашого весілля"} />
            </h2>
          </div>
          {scheduleItems.length ? (
            <ol className="wsite-fa-schedule__list">
              {scheduleItems.map((item, index) => (
                <li
                  key={`${item.title}-${index}`}
                  className="wsite-fa-schedule__item"
                >
                  <span className="wsite-fa-schedule__time">({item.time})</span>
                  <h3 className="wsite-fa-schedule__name">
                    {item.title || `Подія ${index + 1}`}
                  </h3>
                  {item.detail ? (
                    <p className="wsite-fa-schedule__place">{item.detail}</p>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ) : null}

      {sections.story ? (
        <section className="wsite-fa-story">
          <img src={storyImage} alt="" className="wsite-fa-story__photo" />
          <div className="wsite-fa-story__col">
            <FashionStar className="wsite-fa-story__star" />
            <h2 className="wsite-fa__title wsite-fa-story__title">
              <ItalicTitle text={content.storyTitle || "Наша історія"} />
            </h2>
            <div className="wsite-fa-story__text">
              <span className="wsite-fa-story__num">(01)</span>
              <Paragraphs
                text={content.storyBody}
                className="wsite-fa-story__body"
              />
            </div>
          </div>
          <p className="wsite-fa-story__label" aria-hidden>
            Історія кохання
          </p>
        </section>
      ) : null}

      {sections.story ? (
        <section className="wsite-fa-couple">
          <div className="wsite-fa-couple__stack">
            <div className="wsite-fa-couple__names">
              <div className="wsite-fa-couple__first">
                <h2 className="wsite-fa-couple__name wsite-fa-couple__name--first">
                  {bride}
                </h2>
                <span className="wsite-fa-couple__amp" aria-hidden>
                  &amp;
                </span>
              </div>
              <h2 className="wsite-fa-couple__name wsite-fa-couple__name--second">
                {groom}
              </h2>
            </div>
            <div className="wsite-fa-couple__photos">
              <img src={brideImage} alt="" className="wsite-fa-couple__photo" />
              <img src={groomImage} alt="" className="wsite-fa-couple__photo" />
            </div>
          </div>
          <div className="wsite-fa-couple__texts">
            <p className="wsite-fa-couple__text">{content.subheadline}</p>
            <p className="wsite-fa-couple__text">{content.groomBio}</p>
          </div>
        </section>
      ) : null}

      {showProposal ? (
        <section className="wsite-fa-proposal">
          <div className="wsite-fa-proposal__label">
            <Label>Наша мить</Label>
          </div>
          <div className="wsite-fa-proposal__stage">
            <span className="wsite-fa-proposal__frame">
              <img src={proposalLarge} alt="" />
            </span>
            <span className="wsite-fa-proposal__vellum" aria-hidden />
            <img
              src={proposalSmall}
              alt=""
              className="wsite-fa-proposal__small"
            />
            <h2 className="wsite-fa-proposal__title">Як відбулася пропозиція</h2>
          </div>
          <div className="wsite-fa-proposal__card">
            <span className="wsite-fa-proposal__num">(01)</span>
            <Paragraphs
              text={content.proposalBody}
              className="wsite-fa-proposal__body"
            />
          </div>
        </section>
      ) : null}

      {detailItems.length ? (
        <section className="wsite-fa-details">
          <div className="wsite-fa-details__head">
            <h2 className="wsite-fa__title wsite-fa-details__title">
              Деталі <span className="wsite-fa__it">весілля</span>
            </h2>
            <FashionStar className="wsite-fa-details__star" />
          </div>
          <ol className="wsite-fa-details__list">
            {detailItems.map((item, index) => (
              <li key={item.title} className="wsite-fa-details__item">
                <span className="wsite-fa-details__num" aria-hidden>
                  ({String(index + 1).padStart(2, "0")})
                </span>
                <h3 className="wsite-fa-details__name">{item.title}</h3>
                <p className="wsite-fa-details__text">{item.text}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {sections.rsvp ? (
        <section className="wsite-fa-rsvp">
          {content.rsvpDeadline?.trim() ? (
            <Label double>{`До ${content.rsvpDeadline.trim()}`}</Label>
          ) : null}
          <h2 className="wsite-fa__title wsite-fa-rsvp__title">
            <ItalicTitle text="Підтвердіть вашу присутність" italicWords={2} />
          </h2>
          {content.rsvpBody?.trim() ? (
            <p className="wsite-fa-rsvp__body">{content.rsvpBody}</p>
          ) : null}
        </section>
      ) : null}

      <section className="wsite-fa-final">
        <h2 className="wsite-fa-final__title">
          Дуже чекаємо вас на нашому святі
        </h2>
        <img src={finalImage} alt="" className="wsite-fa-final__photo" />
        <p className="wsite-fa-final__names">
          <CoupleNames names={`${bride} & ${groom}`} />
        </p>
      </section>

      <footer className="wsite-fa-footer">
        <span>Зроблено з любовʼю у</span>
        <a href="https://fata.studio" target="_blank" rel="noreferrer">
          <img
            src="/wedding-site/logo-fata-studio.svg"
            alt="fata.studio"
            className="wsite-fa-footer__logo"
            width={159}
            height={27}
          />
        </a>
      </footer>
    </div>
  );
}
