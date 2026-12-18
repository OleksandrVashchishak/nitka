import type { Metadata, Viewport } from "next";
import "@/styles/globals.scss";
import "@/styles/ui/index.scss";

import { AuthProvider } from "@/components/auth-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooterWrapper } from "@/components/site-footer";
import { ToastViewport } from "@/components/toast-viewport";
import { AnalyticsScript } from "@/components/analytics-script";
import { GoogleAnalytics } from "@/components/google-analytics";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import {
  akzidenz,
  akzidenzExt,
  unbounded,
  comforter,
  cormorant,
  cormorantInfant,
  forum,
  greatVibes,
  jost,
  oranienbaum,
  playfair,
  plexMono,
  mak,
  manrope,
  scriptCyr,
  spectral,
} from "@/lib/fonts";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} — планування весілля без хаосу`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // canonical тут не ставимо: він успадковується всіма сторінками без власного
  // (кабінет, 404, токен-посилання) і вказував би на головну. Кожна публічна сторінка задає свій.
  openGraph: {
    type: "website",
    locale: "uk_UA",
    url: siteUrl,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — планування весілля без хаосу`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — планування весілля без хаосу`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk">
      <body
        className={`${akzidenz.variable} ${akzidenzExt.variable} ${unbounded.variable} ${mak.variable} ${cormorant.variable} ${greatVibes.variable} ${forum.variable} ${jost.variable} ${oranienbaum.variable} ${scriptCyr.variable} ${manrope.variable} ${comforter.variable} ${cormorantInfant.variable} ${spectral.variable} ${playfair.variable} ${plexMono.variable} antialiased`}
      >
        <AuthProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooterWrapper />
          <ToastViewport />
        </AuthProvider>
        <AnalyticsScript />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
