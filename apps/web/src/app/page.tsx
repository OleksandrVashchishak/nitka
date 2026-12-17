import type { Metadata } from "next";
import { HomeLanding } from "@/components/home-landing";
import { SITE_NAME } from "@/lib/site";
import { buildHomeJsonLd, serializeJsonLd } from "@/lib/service-json-ld";

const TITLE = `Онлайн-планер на весілля: чек лист, бюджет, гості · ${SITE_NAME}`;
const DESCRIPTION =
  "Безкоштовний онлайн-планер на весілля українською: чек лист підготовки, бюджет, список гостей, розсадка й електронні запрошення — плануйте весілля вдвох в одному місці.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "uk_UA",
    url: "/",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildHomeJsonLd()) }}
      />
      <HomeLanding />
    </>
  );
}
