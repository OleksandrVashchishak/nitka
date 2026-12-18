import type { Metadata } from "next";
import { ServiceReadMore } from "@/components/service-read-more";
import { DEFAULT_OG_IMAGE } from "@/lib/site";
import {
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  PlanDnyaPage,
} from "@/components/plan-dnya-page";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/plan-dnya" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: "/plan-dnya",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    images: [DEFAULT_OG_IMAGE],
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

export default function PlanDnyaRoute() {
  return (
    <>
      <PlanDnyaPage />
      <ServiceReadMore topic="den-vesillya" />
    </>
  );
}
