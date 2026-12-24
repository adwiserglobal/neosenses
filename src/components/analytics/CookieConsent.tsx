"use client";

import { useEffect, useState } from "react";
import {
  MARKETING_CONSENT_EVENT,
  OPEN_COOKIE_SETTINGS_EVENT,
  readMarketingConsent,
  saveMarketingConsent,
} from "@/lib/analytics/meta-pixel";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<"granted" | "denied" | null>(null);

  useEffect(() => {
    const saved = readMarketingConsent();
    setCurrent(saved);
    setVisible(saved === null);

    const openSettings = () => setVisible(true);
    const syncChoice = () => setCurrent(readMarketingConsent());

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings);
    window.addEventListener(MARKETING_CONSENT_EVENT, syncChoice);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings);
      window.removeEventListener(MARKETING_CONSENT_EVENT, syncChoice);
    };
  }, []);

  function escolher(consentimento: "granted" | "denied") {
    saveMarketingConsent(consentimento);
    setCurrent(consentimento);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <section
      aria-label="Preferências de cookies"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-5xl rounded-2xl border border-border bg-white/95 p-4 shadow-[0_12px_50px_rgba(35,20,40,0.18)] backdrop-blur-md sm:inset-x-5 sm:p-5"
      role="region"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary-800">Sua privacidade importa</p>
          <p className="mt-1 text-xs leading-relaxed text-text-muted sm:text-sm">
            Usamos cookies essenciais para o funcionamento do site. Com sua autorização,
            também usamos cookies de marketing da Meta para medir visitas e interações e
            melhorar nossos anúncios. Você pode recusar ou mudar sua escolha a qualquer momento.
          </p>
          <a
            href="/legal/privacidade"
            className="mt-2 inline-block text-xs font-medium text-secondary-700 underline underline-offset-4 hover:text-secondary-900"
          >
            Leia nossa Política de Privacidade
          </a>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => escolher("denied")}
            className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-medium text-primary-800 transition hover:bg-warm-gray/60"
          >
            Recusar marketing
          </button>
          <button
            type="button"
            onClick={() => escolher("granted")}
            className="rounded-lg bg-primary-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
          >
            Aceitar marketing
          </button>
        </div>
      </div>
      {current && (
        <p className="mt-2 text-[11px] text-text-muted">
          Preferência atual: {current === "granted" ? "marketing autorizado" : "marketing recusado"}.
        </p>
      )}
    </section>
  );
}
