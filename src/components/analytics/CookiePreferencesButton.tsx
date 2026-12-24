"use client";

import { OPEN_COOKIE_SETTINGS_EVENT } from "@/lib/analytics/meta-pixel";

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}
      className="transition-colors hover:text-secondary-500"
    >
      Preferências de cookies
    </button>
  );
}
