"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import "@/styles/globals.scss";
import "@/styles/ui/index.scss";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import {
  akzidenz,
  akzidenzExt,
  cormorant,
  greatVibes,
  oranienbaum,
  mak,
  manrope,
  scriptCyr,
} from "@/lib/fonts";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="uk">
      <body
        className={`${akzidenz.variable} ${akzidenzExt.variable} ${mak.variable} ${cormorant.variable} ${greatVibes.variable} ${oranienbaum.variable} ${scriptCyr.variable} ${manrope.variable} antialiased`}
      >
        <ErrorState
          code="500"
          title="Щось пішло не так"
          text="Сервіс тимчасово недоступний. Спробуйте оновити сторінку за кілька хвилин."
        >
          <Button tone="dark" onClick={reset}>
            Спробувати ще раз
          </Button>
        </ErrorState>
      </body>
    </html>
  );
}
