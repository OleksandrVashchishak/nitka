import Script from "next/script";

const WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const HOST = process.env.NEXT_PUBLIC_UMAMI_HOST || "https://stats.fatastudio.com";

/**
 * Umami (self-hosted, без cookie). Без NEXT_PUBLIC_UMAMI_WEBSITE_ID нічого не рендерить —
 * локально й у тестах аналітики немає.
 * Перед відправкою: адмінку не рахуємо, токени з посилань-запрошень вирізаємо.
 */
const BEFORE_SEND = `window.fataUmamiBeforeSend=function(t,p){
if(!p||typeof p.url!=="string")return p;
if(/^\\/admin(\\/|$)/.test(p.url))return null;
p.url=p.url.replace(/^\\/(partner-invite|day-plan\\/invite|day-plan\\/shared|reset-password|inspiration)\\/[^/?#]+/,"/$1/:id");
return p;};`;

export function AnalyticsScript() {
  if (!WEBSITE_ID) return null;
  return (
    <>
      <Script id="umami-before-send" strategy="afterInteractive">
        {BEFORE_SEND}
      </Script>
      <Script
        src={`${HOST}/s.js`}
        strategy="afterInteractive"
        data-website-id={WEBSITE_ID}
        data-host-url={HOST}
        data-exclude-search="true"
        data-exclude-hash="true"
        data-before-send="fataUmamiBeforeSend"
      />
    </>
  );
}
