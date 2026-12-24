"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import {
  isProductionTrackingHost,
  isTrackablePublicLocation,
  MARKETING_CONSENT_EVENT,
  readMarketingConsent,
  revokeMetaPixelAndClearCookies,
  trackMetaEvent,
} from "@/lib/analytics/meta-pixel";

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";

function idDaExperienciaAtual(): string | null {
  const elemento = document.querySelector<HTMLElement>("[data-meta-experience-id]");
  const id = elemento?.dataset.metaExperienceId?.trim();
  if (!id || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) return null;
  return id;
}

function posicaoDoContato(anchor: HTMLAnchorElement, experienciaId: string | null) {
  if (anchor.dataset.metaPosition === "floating") return "floating" as const;
  if (anchor.closest("header")) return "header" as const;
  if (anchor.closest("footer")) return "footer" as const;
  if (experienciaId) return "experience_content" as const;
  if (window.location.pathname.startsWith("/para-facilitadores")) return "landing_page" as const;
  return "page_content" as const;
}

export function MetaPixel() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<"granted" | "denied" | null>(null);
  const [hostAllowed, setHostAllowed] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const lastPageRef = useRef<string | null>(null);

  useEffect(() => {
    setConsent(readMarketingConsent());
    setHostAllowed(isProductionTrackingHost());

    const syncConsent = () => {
      const next = readMarketingConsent();
      setConsent(next);
      if (next !== "granted") {
        setScriptReady(false);
        lastPageRef.current = null;
        revokeMetaPixelAndClearCookies();
      }
    };

    window.addEventListener(MARKETING_CONSENT_EVENT, syncConsent);
    return () => window.removeEventListener(MARKETING_CONSENT_EVENT, syncConsent);
  }, []);

  useEffect(() => {
    if (!scriptReady || consent !== "granted" || !PIXEL_ID || !hostAllowed) return;
    if (!isTrackablePublicLocation()) return;
    if (lastPageRef.current === pathname) return;

    lastPageRef.current = pathname;
    trackMetaEvent("PageView");

    if (pathname.startsWith("/experiencias/")) {
      const experienciaId = idDaExperienciaAtual();
      if (experienciaId) {
        trackMetaEvent("ViewContent", {
          content_ids: [`experience_${experienciaId}`],
          content_type: "experience",
        });
      }
    }
  }, [pathname, scriptReady, consent, hostAllowed]);

  useEffect(() => {
    if (!scriptReady || consent !== "granted" || !PIXEL_ID || !hostAllowed) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      const experienciaId = idDaExperienciaAtual();
      const whatsapp =
        url.protocol === "https:" &&
        ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname.toLowerCase());

      if (whatsapp) {
        trackMetaEvent("Contact", {
          button_position: posicaoDoContato(anchor, experienciaId),
          ...(experienciaId ? { content_ids: [`experience_${experienciaId}`] } : {}),
        });
        return;
      }

      // O único destino de reserva configurado no site. O clique inicia a
      // passagem para a plataforma externa; a etapa e a compra real precisam
      // ser medidas dentro dela.
      const reservaExterna =
        url.protocol === "https:" &&
        (url.hostname === "neosenses.suareservaonline.com.br" ||
          url.hostname.endsWith(".suareservaonline.com.br"));

      if (reservaExterna && experienciaId) {
        trackMetaEvent("InitiateCheckout", {
          content_ids: [`experience_${experienciaId}`],
          content_type: "experience",
          button_position: "experience_booking",
        });
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [scriptReady, consent, hostAllowed]);

  if (!PIXEL_ID || !hostAllowed || consent !== "granted") return null;

  return (
    <Script
      id="neosenses-meta-pixel"
      strategy="afterInteractive"
      onReady={() => {
        const aindaAutorizado =
          readMarketingConsent() === "granted" && isProductionTrackingHost();
        if (typeof window.fbq !== "function") return;
        if (!aindaAutorizado) {
          revokeMetaPixelAndClearCookies();
          return;
        }
        window.fbq("consent", "grant");
        window.__neosensesMetaPixelReady = true;
        setScriptReady(true);
      }}
    >
      {`!function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('consent','revoke');
      fbq('set','autoConfig',false,'${PIXEL_ID}');
      fbq('init','${PIXEL_ID}');`}
    </Script>
  );
}
