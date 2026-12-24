"use client";

export type MetaStandardEvent =
  | "PageView"
  | "ViewContent"
  | "Contact"
  | "Lead"
  | "InitiateCheckout"
  | "Purchase";

export type MetaEventParams = {
  content_ids?: string[];
  content_type?: "experience";
  button_position?: "floating" | "header" | "footer" | "experience_content" | "landing_page" | "page_content" | "experience_booking";
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: (...args: unknown[]) => void;
    __neosensesMetaPixelReady?: boolean;
    __neosensesMetaPixelLastPage?: string | null;
  }
}

export const MARKETING_CONSENT_EVENT = "neosenses:marketing-consent-change";
export const OPEN_COOKIE_SETTINGS_EVENT = "neosenses:open-cookie-settings";
const CONSENT_COOKIE = "neosenses_marketing_consent";
const CONSENT_MAX_AGE = 60 * 60 * 24 * 180;

export type MarketingConsent = "granted" | "denied" | null;

export function readMarketingConsent(): MarketingConsent {
  if (typeof document === "undefined") return null;
  const value = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`))
    ?.split("=")[1];

  return value === "granted" || value === "denied" ? value : null;
}

export function subscribeMarketingConsent(onChange: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(MARKETING_CONSENT_EVENT, onChange);
  return () => window.removeEventListener(MARKETING_CONSENT_EVENT, onChange);
}

export function serverMarketingConsentSnapshot(): undefined {
  return undefined;
}

export function saveMarketingConsent(consent: Exclude<MarketingConsent, null>) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${consent}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(MARKETING_CONSENT_EVENT));
}

export function isProductionTrackingHost(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.location.hostname === "www.neosenses.com.br" ||
    window.location.hostname === "neosenses.com.br"
  );
}

export function isTrackablePublicLocation(): boolean {
  if (typeof window === "undefined") return false;

  // Nunca envie URL com query string: links com tokens, códigos ou dados
  // pessoais não devem chegar ao Pixel.
  if (window.location.search.length > 0) return false;

  const path = window.location.pathname;

  // As páginas individuais de experiências podem revelar temas espirituais
  // ou religiosos pelo próprio slug. O Pixel inclui a URL pública no evento,
  // portanto esses caminhos ficam fora de todo rastreamento do navegador.
  if (path.startsWith("/experiencias/") || path.startsWith("/blog/")) return false;

  if (
    path === "/roteiro" ||
    path.startsWith("/roteiro/") ||
    path.startsWith("/admin") ||
    path.startsWith("/api/") ||
    path === "/login" ||
    path.startsWith("/primeiro-acesso")
  ) {
    return false;
  }

  return true;
}

function safeParams(params: MetaEventParams): MetaEventParams {
  const result: MetaEventParams = {};

  if (
    Array.isArray(params.content_ids) &&
    params.content_ids.length === 1 &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(params.content_ids[0])
  ) {
    result.content_ids = params.content_ids;
  }
  if (params.content_type === "experience") result.content_type = "experience";

  const positions: NonNullable<MetaEventParams["button_position"]>[] = [
    "floating",
    "header",
    "footer",
    "experience_content",
    "landing_page",
    "page_content",
    "experience_booking",
  ];
  if (params.button_position && positions.includes(params.button_position)) {
    result.button_position = params.button_position;
  }

  return result;
}

export function trackMetaEvent(
  event: MetaStandardEvent,
  params: MetaEventParams = {}
): boolean {
  if (
    typeof window === "undefined" ||
    !isProductionTrackingHost() ||
    !isTrackablePublicLocation() ||
    readMarketingConsent() !== "granted" ||
    window.__neosensesMetaPixelReady !== true ||
    typeof window.fbq !== "function"
  ) {
    return false;
  }

  const sanitized = safeParams(params);
  if (Object.keys(sanitized).length > 0) {
    window.fbq("track", event, sanitized);
  } else {
    window.fbq("track", event);
  }
  return true;
}

export function revokeMetaPixelAndClearCookies() {
  if (typeof window === "undefined") return;

  if (typeof window.fbq === "function") {
    window.fbq("consent", "revoke");
  }
  window.__neosensesMetaPixelReady = false;
  window.__neosensesMetaPixelLastPage = null;

  const names = ["_fbp", "_fbc"];
  const domains = ["", "; domain=neosenses.com.br", "; domain=.neosenses.com.br"];
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain}${secure}`;
    }
  }
}
