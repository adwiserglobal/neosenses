"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";
import {
   OPEN_COOKIE_SETTINGS_EVENT,
  readMarketingConsent,
  saveMarketingConsent,
  serverMarketingConsentSnapshot,
  subscribeMarketingConsent,
} from "@/lib/analytics/meta-pixel";

export function CookieConsent() {
  const consent = useSyncExternalStore(
    subscribeMarketingConsent,
    readMarketingConsent,
    serverMarketingConsentSnapshot
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const openSettings = () => setSettingsOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings);
  }, []);

  function escolher(consentimento: "granted" | "denied") {
    saveMarketingConsent(consentimento);
    setSettingsOpen(false);
  }

  const visible = consent === null || settingsOpen;
  if (!visible) return null;

  return (
    <section
      aria-label="Preferências de cookies"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-5xl rounded-2xl border border-border bg-white/95 p-4 shadow-[0_12px_50px_rgba(35,20,40,0.18)] backdrop-blur-md sm:inset-x-5 sm:p-5"
      role="region"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <Cookie className="h-5 w-5 shrink-0 text-secondary-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-primary-800">Sua privacidade importa</p>
          </div>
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
            Recusar cookies
          </button>
          <button
            type="button"
            onClick={() => escolher("granted")}
            className="rounded-lg bg-primary-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
          >
            Aceitar cookies
          </button>
        </div>
      </div>
    </section>
  );
}
