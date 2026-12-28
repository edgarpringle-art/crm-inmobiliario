"use client";

import { useEffect } from "react";

// Google Analytics 4 for the public site only. Mounted in the catalogo and p layouts, never in the
// CRM, /ver (personal client proposals) or /ficha. It loads only on panamainmo.com, so local,
// preview and CRM-domain visits are not counted. The ID is public (it is visible in the page).
const GA4_ID = "G-0881X7XC9V";
const HOSTS = ["panamainmo.com", "www.panamainmo.com"];

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}

function start() {
  if (window.gtag) return; // already loaded (moving between the two public layouts)
  window.dataLayer = window.dataLayer || [];
  // gtag.js only understands the real `arguments` object, not an array.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA4_ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
  document.head.appendChild(s);
}

const eventFor = (a: HTMLAnchorElement) =>
  a.hostname === "wa.me" ? "whatsapp_click" : a.protocol === "tel:" ? "llamada_click" : a.protocol === "mailto:" ? "email_click" : null;

export default function GoogleAnalytics() {
  useEffect(() => {
    if (!HOSTS.includes(location.hostname)) return;
    start();
    // Never calls preventDefault: links and WaGate work the same if analytics is blocked.
    const onClick = (e: MouseEvent) => {
      try {
        const a = (e.target as HTMLElement)?.closest?.("a[href]") as HTMLAnchorElement | null;
        const name = a && eventFor(a);
        if (!a || !name) return;
        const propiedad = location.pathname.match(/^(?:\/en)?\/p\/([^/?#]+)/)?.[1] || a.dataset.propertyId;
        window.gtag?.("event", name, { pagina: location.pathname, ...(propiedad ? { propiedad } : {}) });
      } catch { /* never break the page for analytics */ }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
