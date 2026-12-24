"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import {
  isProductionTrackingHost,
  isTrackablePublicLocation,
  readMarketingConsent,
  revokeMetaPixelAndClearCookies,
  serverMarketingConsentSnapshot,
  subscribeMarketingConsent,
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
  const consent = useSyncExternalStore(
    subscribeMarketingConsent,
    readMarketingConsent,
    serverMarketingConsentSnapshot
  );
  const hostAllowed = typeof window !== "undefined" && isProductionTrackingHost();

  if (!PIXEL_ID || !hostAllowed || consent !== "granted") return null;
  return <MetaPixelGranted pathname={pathname} />;
}

function MetaPixelGranted({ pathname }: { pathname: string }) {
  const [scriptReady, setScriptReady] = useState(false);
  const lastPageRef = useRef<string | null>(null);

  // O componente só existe enquanto há consentimento. Ao revogar, o unmount
  // interrompe o envio e limpa os cookies do Pixel que pertencem ao domínio.
  useEffect(() => () => revokeMetaPixelAndClearCookies(), []);

  useEffect(() => {
    if (!scriptReady || readMarketingConsent() !== "granted") return;
    if (!isTrackablePublicLocation()) return;
    if (lastPageRef.current === pathname) return;

    // A primeira visualização é enviada junto da inicialização do Pixel.
    // Este marcador evita duplicidade quando o efeito do App Router roda.
    if (window.__neosensesMetaPixelLastPage === pathname) {
      lastPageRef.current = pathname;
      return;
    }

    if (trackMetaEvent("PageView")) {
      lastPageRef.current = pathname;
      window.__neosensesMetaPixelLastPage = pathname;
    }

    // As páginas individuais de experiências são excluídas para que a URL
    // não revele temas espirituais ou religiosos à Meta. ViewContent fica
    // desativado até existir um identificador e URL não sensíveis.
  }, [pathname, scriptReady]);

  useEffect(() => {
    // O listener é instalado assim que o consentimento existe. A flag de
    // prontidão é definida no próprio bootstrap do Pixel, sem depender do
    // callback onReady do next/script.
    if (readMarketingConsent() !== "granted" || !isProductionTrackingHost()) return;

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
      }

      // A transferência para a SuaReservaOnline não comprova que a pessoa
      // iniciou o checkout. O evento deve ser instalado na etapa real da
      // plataforma externa, não no clique de saída deste site.
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [scriptReady]);

  // Não carregar a biblioteca em páginas com conteúdo individual de
  // experiência/artigo ou URL com query string. A Meta recebe a URL pública
  // associada aos eventos do Pixel.
  if (!isTrackablePublicLocation()) return null;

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
      if (document.cookie.split(';').some(function(c){return c.trim()==='neosenses_marketing_consent=granted'})) {
        fbq('consent','grant');
        fbq('set','autoConfig',false,'${PIXEL_ID}');
        fbq('init','${PIXEL_ID}');
        window.__neosensesMetaPixelReady = true;
        fbq('track','PageView');
        window.__neosensesMetaPixelLastPage = window.location.pathname;
      }`}
    </Script>
  );
}
