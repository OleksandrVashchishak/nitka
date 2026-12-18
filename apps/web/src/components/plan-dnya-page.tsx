import Link from "next/link";
import { SERVICE_TOOL_IMAGES } from "@/lib/service-tool-images";
import { Button } from "@/components/ui/button";
import { CabinetNavIcon } from "@/components/cabinet-nav-icons";
import { Reveal } from "@/components/landing/reveal";
import { ServiceHeroVideo } from "@/components/landing/service-hero-video";
import {
  buildServiceJsonLd,
  serializeJsonLd,
} from "@/lib/service-json-ld";
import "@/styles/landing/service.scss";

const FEATURES = [
  {
    icon: "tasks",
    title: "Чіткий погодинний розклад",
    text: "Розпишіть кожну хвилину: від макіяжу нареченої, ранкової фотосесії та виїзної церемонії до винесення торта й фінального салюту.",
  },
  {
    icon: "vendors",
    title: "Живе оновлення для підрядників",
    text: "Внесли правки в таймінг? Вони миттєво відобразяться у фотографа, ведучого, координатора та декоратора у реальному часі.",
  },
  {
    icon: "overview",
    title: "Єдине посилання для всієї команди",
    text: "Не потрібно передруковувати паперові листки чи шукати останню версію файлу в чатах — актуальний план завжди за єдиним посиланням.",
  },
  {
    icon: "dayplan",
    title: "Локації та примітки до кожного етапу",
    text: "Додавайте адреси, контакти відповідальних осіб та важливі нотатки безпосередньо до кожного пункту програми дня.",
  },
] as const;

const COMPARE_ROWS = [
  {
    problem: {
      title:
        "Постійні зміщення таймінгу та форс-мажори, про які потрібно сповіщати десяток підрядників окремо",
      text: "Постійні зміщення таймінгу та форс-мажори, про які потрібно сповіщати десяток підрядників окремо.",
    },
    solution: {
      title:
        "Одноразове редагування в системі — і новий план автоматично оновлено у всіх спеціалістів",
      text: "Одноразове редагування в системі — і новий план автоматично оновлено у всіх спеціалістів.",
    },
  },
  {
    problem: {
      title: "Заплутаність: фотограф працює за одним розкладом, а ведучий та ресторан — за застарілим",
      text: "Заплутаність: фотограф працює за одним розкладом, а ведучий та ресторан — за застарілим.",
    },
    solution: {
      title: "Єдине джерело правди для всієї весільної команди за одного живим посиланням",
      text: "Єдине джерело правди для всієї весільної команди за одного живим посиланням.",
    },
  },
] as const;

function CompareScribble() {
  return (
    <img
      src="/landing/comparison-scribble.svg"
      alt=""
      aria-hidden
      className="fata-service-compare__scribble"
    />
  );
}

function ServiceCompare() {
  return (
    <section className="fata-service-compare">
      <div className="fata-service-shell">
        <h2 className="fata-service-sr-only">
          Типові проблеми планування весільного дня та як їх вирішує fata.studio
        </h2>
        {COMPARE_ROWS.map((row, i) => (
          <div
            className={`fata-service-compare__row fata-service-compare__row--${i + 1}`}
            key={row.problem.title}
          >
            <Reveal className="fata-service-compare__problem">
              <p className="fata-service-compare__eyebrow">Проблема</p>
              <h3 className="fata-service-compare__title">
                {row.problem.title}
              </h3>
              <p className="fata-service-compare__text">{row.problem.text}</p>
            </Reveal>
            <Reveal className="fata-service-compare__solution" delay={120}>
              <CompareScribble />
              <p className="fata-service-compare__eyebrow">Рішення</p>
              <h3 className="fata-service-compare__title">
                {row.solution.title}
              </h3>
              <p className="fata-service-compare__text">{row.solution.text}</p>
            </Reveal>
          </div>
        ))}
      </div>
    </section>
  );
}

const AUDIENCE = [
  {
    title: "Пара, яка цінує чіткість та весілля без запізнень",
    text: "Тримайте всі етапи свята під контролем — від опівдню наречених до завершення вечірньої програми.",
  },
  {
    title: "Наречені, які працюють із великою командою підрядників",
    text: "Заощадьте час на дзвінках та переписках: ведучий, фотограф, відеограф і координатор бачать той самий актуальний таймінг.",
  },
  {
    title: "Ті, хто організовує весілля самостійно",
    text: "Простий інструмент замінить професійного розпорядника у питанні координації часу між спеціалістами.",
  },
  {
    title: "Пара з насиченою програмою та кількома локаціями",
    text: "Зручно вказуйте адреси зйомки, церкви, ресторану та час на переїзди між ними.",
  },
] as const;

function ServiceAudience() {
  return (
    <section className="fata-service-audience">
      <div className="fata-service-audience__main fata-service-shell">
        <h2 className="fata-service-audience__title">
          Для кого підійде ця функція
        </h2>
        <div className="fata-service-audience__list">
          {AUDIENCE.map((item, i) => (
            <Reveal
              className="fata-service-audience__item"
              key={item.title}
              delay={i * 80}
            >
              <p className="fata-service-audience__num">
                {String(i + 1).padStart(2, "0")}
              </p>
              <div className="fata-service-audience__body">
                <h3 className="fata-service-audience__item-title">
                  {item.title}
                </h3>
                <p className="fata-service-audience__item-text">
                  {item.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceFeatures() {
  return (
    <section className="fata-service-features">
      <div className="fata-service-shell">
        <h2 className="fata-service-features__title">
          Як це полегшить підготовку до весілля?
        </h2>
        <div className="fata-service-features__grid">
          {FEATURES.map((feature, i) => (
            <Reveal
              className="fata-service-card"
              key={feature.title}
              delay={i * 80}
            >
              <div className="fata-service-card__icon">
                <CabinetNavIcon name={feature.icon} size={24} />
              </div>
              <h3 className="fata-service-card__title">{feature.title}</h3>
              <p className="fata-service-card__text">{feature.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const HOW_IT_WORKS = [
  {
    icon: "dayplan",
    title: "Створіть погодинні блоки дня",
    text: "Вкажіть час початку та завершення кожного етапу (ранок, зйомка, церемонія, банкет, перший танець, торт).",
  },
  {
    icon: "vendors",
    title: "Додайте деталі, локації та примітки",
    text: "Зазначте необхідні адреси, номери телефонів та інструкції для підрядників під кожним пунктом.",
  },
  {
    icon: "overview",
    title: "Надішліть посилання команді",
    text: "Скопіюйте посилання та відправте підрядникам. Усі наступні зміни синхронізуватимуться автоматично.",
  },
] as const;

function ServiceHowItWorks() {
  return (
    <section className="fata-service-how">
      <div className="fata-service-shell">
        <h2 className="fata-service-how__title">Як це працює?</h2>
        <div className="fata-service-how__grid">
          {HOW_IT_WORKS.map((step, i) => (
            <Reveal className="fata-service-card" key={step.title} delay={i * 80}>
              <div className="fata-service-card__icon">
                <CabinetNavIcon name={step.icon} size={24} />
              </div>
              <h3 className="fata-service-card__title">
                {i + 1}. {step.title}
              </h3>
              <p className="fata-service-card__text">{step.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  {
    q: "Як підрядники дізнаються про зміни в таймінгу?",
    a: "Підрядники переходять за наданим унікальним посиланням. Коли ви редагуєте час чи додаєте новий пункт в особистому кабінеті, сторінка підрядників автоматично відображає оновлені дані без потреби надсилати файл наново.",
  },
  {
    q: "Чи можуть підрядники самі редагувати мій план дня?",
    a: "За замовчуванням підрядники мають доступ лише у режимі перегляду, щоб уникнути випадкових помилок, але завжди бачать найновішу версію.",
  },
  {
    q: "Чи безкоштовний цей інструмент?",
    a: "Так, створення, редагування та шеринг весільного таймінгу повністю безкоштовні.",
  },
] as const;

function ServiceFaq() {
  return (
    <section className="fata-service-faq">
      <div className="fata-service-faq__main fata-service-shell">
        <h2 className="fata-service-faq__title">Часті питання</h2>
        <div className="fata-service-faq__list">
          {FAQ.map((item, i) => (
            <Reveal
              className="fata-service-faq__item"
              key={item.q}
              delay={Math.min(i, 3) * 60}
            >
              <h3 className="fata-service-faq__q">{item.q}</h3>
              <p className="fata-service-faq__a">{item.a}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceCta() {
  return (
    <section className="fata-service-cta">
      <Reveal className="fata-service-cta__reveal">
        <h2 className="fata-service-cta__title">
          <span className="fata-service-cta__title-light">
            Готові спланувати
          </span>
          <br />
          <span className="fata-service-cta__title-accent">ідеальний день?</span>
        </h2>
        <div className="fata-service-cta__action">
          <Button href="/register" tone="ink" size="l">
            Скласти таймінг безкоштовно
          </Button>
        </div>
      </Reveal>
    </section>
  );
}

const OTHER_TOOLS = [
  {
    href: "/pidryadnyky",
    title: "Підрядники",
    text: "Єдиний список фахівців, облік їхніх контактів, статусів бронювання та завдатків.",
  },
  {
    href: "/spysok-gostey",
    title: "Список гостей",
    text: "Зручний облік запрошених за парами та сім'ями, підтвердження присутності та статистика.",
  },
  {
    href: "/rozsadka-gostey",
    title: "Розсадка гостей",
    text: "Інтерактивна схема столів та розсадка гостей для вашого банкету.",
  },
] as const;

function ServiceOtherTools() {
  return (
    <section className="fata-service-other">
      <div className="fata-service-shell">
        <h2 className="fata-service-other__title">Інші інструменти для пари</h2>
        <div className="fata-service-other__grid">
          {OTHER_TOOLS.map((tool, i) => (
            <Reveal
              className="fata-service-other__card"
              key={tool.href}
              delay={i * 80}
            >
              <div className="fata-service-other__image">
                {SERVICE_TOOL_IMAGES[tool.href] ? (
                  <img
                    src={SERVICE_TOOL_IMAGES[tool.href]}
                    alt=""
                    width={1256}
                    height={928}
                    loading="lazy"
                    decoding="async"
                  />
                ) : null}
              </div>
              <h3 className="fata-service-other__card-title">{tool.title}</h3>
              <p className="fata-service-other__card-text">{tool.text}</p>
              <Link href={tool.href} className="fata-service-other__link">
                Читати <img src="/landing/chevron-right.svg" alt="" width={14} height={14} />
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export const PAGE_TITLE =
  "Погодинний план весільного дня з авто-синхронізацією для підрядників";
export const PAGE_DESCRIPTION =
  "Складайте таймінг весілля онлайн, діліться посиланням із командою — зміни миттєво оновлюються у всіх підрядників.";

export function PlanDnyaPage() {
  const jsonLd = buildServiceJsonLd({
    path: "/plan-dnya",
    title: PAGE_TITLE,
    shortName: "План дня весілля",
    description: PAGE_DESCRIPTION,
    faq: FAQ,
  });

  return (
    <div className="fata-service-hero">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="fata-service-hero__main">
        <div className="fata-service-hero__copy">
          <p className="fata-service-hero__eyebrow">
            FATA.STUDIO • ПЛАН ДНЯ
          </p>
          <h1 className="fata-service-hero__title">{PAGE_TITLE}</h1>
          <p className="fata-service-hero__lead">
            Складайте таймінг весілля онлайн, додавайте локації та важливі
            деталі. Поділіться посиланням із командою — будь-які зміни
            миттєво оновлюються у всіх спеціалістів без додаткових дзвінків
            та повторних розсилок.
          </p>
          <div className="fata-service-hero__actions">
            <Button href="/register" tone="dark" size="l">
              Скласти таймінг безкоштовно
            </Button>
            <Button href="/login" tone="outline" size="l">
              Увійти
            </Button>
          </div>
        </div>

        <div className="fata-service-hero__media fata-service-hero__media--video">
          <ServiceHeroVideo
            src="/landing/hero/dayplan.mp4"
            poster="/landing/hero/dayplan-poster.jpg"
            label="Як працює план дня у fata.studio"
          />
        </div>
      </div>

      <ServiceFeatures />
      <ServiceCompare />
      <ServiceAudience />
      <ServiceHowItWorks />
      <ServiceFaq />
      <ServiceCta />
      <ServiceOtherTools />
    </div>
  );
}
