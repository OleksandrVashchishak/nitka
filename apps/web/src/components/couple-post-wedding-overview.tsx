"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getBudget } from "@/lib/budget-api";
import {
  getDashboardInsights,
  getVendorPipeline,
  type DashboardInsights,
  type VendorPipeline,
  type Wedding,
} from "@/lib/dashboard-api";
import { CabinetNotificationsBell } from "@/components/cabinet-notifications";
import { CabinetProfileMenu } from "@/components/cabinet-profile-menu";
import { BrandLogo } from "@/components/brand-logo";

const USD_RATE = 41;

function formatMoneyUsd(uah: number) {
  const usd = Math.round(uah / USD_RATE);
  return `$${new Intl.NumberFormat("en-US").format(usd)}`;
}

const MONTHS = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

function plural(n: number, one: string, few: string, many: string) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/** «12 жовтня 2026 · Львів»; місто пропускаємо, якщо його не обрали (як в апці). */
function postWeddingMeta(wedding: Wedding) {
  const [year, month, day] = (wedding.date ?? "").slice(0, 10).split("-").map(Number);
  const monthName = month ? MONTHS[month - 1] : undefined;
  const date = year && monthName && day ? `${day} ${monthName} ${year}` : "";
  const city = wedding.cityUndecided ? "" : (wedding.city ?? "").trim();
  return [date, city].filter(Boolean).join(" · ");
}

export function CouplePostWeddingOverview({
  wedding,
  partnerOneFirst,
  partnerTwoFirst,
  partnerInitials,
}: {
  wedding: Wedding;
  partnerOneFirst: string;
  partnerTwoFirst: string;
  partnerInitials: string;
}) {
  const [insights, setInsights] = useState<DashboardInsights | null>(null);
  const [pipeline, setPipeline] = useState<VendorPipeline | null>(null);
  const [spend, setSpend] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [insightsData, pipelineData, budgetData] =
          await Promise.all([
            getDashboardInsights(),
            getVendorPipeline().catch(() => null),
            getBudget().catch(() => null),
          ]);
        if (cancelled) return;
        setInsights(insightsData);
        setPipeline(pipelineData);
        if (budgetData?.items?.length) {
          setSpend(
            budgetData.items.reduce(
              (total, item) => total + Math.max(item.actual, item.estimated),
              0,
            ),
          );
        } else if (insightsData) {
          setSpend(
            Math.max(insightsData.budget.actual, insightsData.budget.estimated),
          );
        } else {
          setSpend(0);
        }
      } catch {
        if (!cancelled) setSpend(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const guests =
    insights?.rsvp.yes ||
    insights?.rsvp.total ||
    wedding.guests ||
    0;
  const vendors =
    pipeline?.manual.length ??
    insights?.pipeline.total ??
    0;
  const spendValue = spend ?? 0;
  const coupleNames = [partnerOneFirst, partnerTwoFirst]
    .map((name) => name.trim())
    .filter(Boolean)
    .join(" та ");
  const headline = coupleNames
    ? `${coupleNames}, вітаємо Вас з одруженням!`
    : "Вітаємо Вас з одруженням!";
  const meta = postWeddingMeta(wedding);

  return (
    <div className="cabinet-overview cabinet-overview--post">
      <div className="cabinet-overview-top">
        <BrandLogo href="/dashboard" className="cabinet-mobile-brand" />
        <div className="cabinet-overview-greeting">
          <h1>Ви це зробили!</h1>
        </div>
        <div className="cabinet-overview-actions">
          <CabinetNotificationsBell />
          <CabinetProfileMenu initials={partnerInitials} />
        </div>
      </div>

      <div className="cabinet-post">
        <h2 className="cabinet-post-title">{headline}</h2>
        {meta ? <p className="cabinet-post-meta">{meta}</p> : null}

        <Image
          src="/cabinet/post-wedding-couple.png"
          alt="Наречені цокаються келихами на дивані серед подарунків"
          width={1280}
          height={960}
          className="cabinet-post-art"
          sizes="(max-width: 720px) 100vw, 720px"
          priority
        />

        {/* Підсумки одним рядком: гості · бюджет · підрядники (як в апці) */}
        <div className="cabinet-post-summary">
          <div className="cabinet-post-summary__item">
            <p className="cabinet-post-summary__value">{guests}</p>
            <p className="cabinet-post-summary__caption">
              {plural(guests, "гість", "гості", "гостей")}
            </p>
          </div>
          <div className="cabinet-post-summary__item">
            <p className="cabinet-post-summary__value">{formatMoneyUsd(spendValue)}</p>
            <p className="cabinet-post-summary__caption">бюджет</p>
          </div>
          <div className="cabinet-post-summary__item">
            <p className="cabinet-post-summary__value">{vendors}</p>
            <p className="cabinet-post-summary__caption">
              {plural(vendors, "підрядник", "підрядники", "підрядників")}
            </p>
          </div>
        </div>

        <p className="cabinet-post-thanks">
          Дякуємо, що обрали fata.studio для планування вашого весілля. Бажаємо
          вам щастя та любові!
        </p>

        <div className="cabinet-post-actions">
          <Link
            href="/feedback"
            className="cabinet-post-btn cabinet-post-btn--ink"
          >
            Залишити відгук
          </Link>
        </div>
      </div>
    </div>
  );
}
