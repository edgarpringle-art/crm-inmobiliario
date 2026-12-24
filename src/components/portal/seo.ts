// SEO helpers: canonical site URL and the search landing pages
// (/venta, /venta/apartamentos, /venta/costa-del-este, /venta/apartamentos/costa-del-este).

import type { PortalProperty } from "./brand";

export const SITE_URL = "https://panamainmo.com";

/** Canonical + hreflang for a public page ("/servicios", "/p/abc"); English lives under /en. */
export function pageAlternates(path: string, lang: "es" | "en", qs = "") {
  const es = `${SITE_URL}${path === "/" ? "" : path}`;
  const en = `${SITE_URL}/en${path === "/" ? "" : path}`;
  return {
    canonical: (lang === "en" ? en : es) + qs,
    languages: { es: es + qs, en: en + qs, "x-default": es + qs },
  };
}
export const MIN_ZONE_LISTINGS = 2; // fewer listings → no zone page (thin content hurts rankings)

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const OPS = { venta: "VENTA", alquiler: "ALQUILER" } as const;
export type OpSlug = keyof typeof OPS;

// Type slugs → property types. Apartments include penthouses (that's how people search).
export const TYPES: Record<string, { types: string[]; es: string; en: string }> = {
  apartamentos: { types: ["APARTAMENTO", "PENTHOUSE"], es: "Apartamentos", en: "Apartments" },
  casas: { types: ["CASA", "VILLA"], es: "Casas", en: "Homes" },
  penthouses: { types: ["PENTHOUSE"], es: "Penthouses", en: "Penthouses" },
  terrenos: { types: ["TERRENO"], es: "Terrenos", en: "Land" },
  locales: { types: ["LOCAL"], es: "Locales comerciales", en: "Retail spaces" },
  oficinas: { types: ["OFICINA"], es: "Oficinas", en: "Offices" },
  proyectos: { types: ["PROYECTO"], es: "Proyectos", en: "New developments" },
  bodegas: { types: ["NAVE"], es: "Bodegas y galeras", en: "Warehouses" },
};

export interface Landing { op: OpSlug; type: string | null; zone: string | null }

const isOp = (p: PortalProperty, op: OpSlug) =>
  p.operationType === OPS[op] || p.operationType === "VENTA_Y_ALQUILER";

/** Zones a listing belongs to: barrio, corregimiento and district (slug → display name). */
export function zonesOf(p: PortalProperty): { slug: string; name: string }[] {
  const out: { slug: string; name: string }[] = [];
  for (const raw of [p.sector, p.corregimiento, p.city]) {
    if (!raw) continue;
    // The district "Panamá" is Panama City — name it that way (clearer, and it's how people search).
    const n = slugify(raw) === "panama" ? "Ciudad de Panamá" : raw;
    const slug = slugify(n);
    if (slug && !out.some((z) => z.slug === slug)) out.push({ slug, name: n });
  }
  return out;
}

export function matchesLanding(p: PortalProperty, l: Landing): boolean {
  if (!isOp(p, l.op)) return false;
  if (l.type && !TYPES[l.type]?.types.includes(p.propertyType)) return false;
  if (l.zone && !zonesOf(p).some((z) => z.slug === l.zone)) return false;
  return true;
}

/** "/venta/apartamentos/costa-del-este" */
export function landingPath(l: Landing): string {
  return "/" + [l.op, l.type, l.zone].filter(Boolean).join("/");
}

/** Parses ["venta", "apartamentos", "costa-del-este"]; the 2nd segment is a type if known, else a zone. */
export function parseLanding(slug: string[]): Landing | null {
  const [op, a, b, ...rest] = slug;
  if (!(op in OPS) || rest.length) return null;
  if (!a) return { op: op as OpSlug, type: null, zone: null };
  if (TYPES[a]) return { op: op as OpSlug, type: a, zone: b || null };
  if (b) return null;
  return { op: op as OpSlug, type: null, zone: a };
}

/** Most common spelling of a zone slug among the listings (for titles). */
export function zoneName(props: PortalProperty[], slug: string): string | null {
  const counts = new Map<string, number>();
  for (const p of props) for (const z of zonesOf(p)) if (z.slug === slug) counts.set(z.name, (counts.get(z.name) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

/** Whether Google may index a landing page. `recent`: zone pages still in their grace period (see landingIndex.ts). */
export function isIndexableLanding(l: Landing, count: number, recent?: Set<string>): boolean {
  if (!l.zone) return count > 0;
  return count >= MIN_ZONE_LISTINGS || (count > 0 && !!recent?.has(landingPath(l)));
}

/** Every landing page worth publishing, with its listing count (used by the sitemap and internal links). */
export function collectLandings(props: PortalProperty[], recent?: Set<string>): (Landing & { count: number })[] {
  const counts = new Map<string, number>();
  const bump = (l: Landing) => { const k = landingPath(l); counts.set(k, (counts.get(k) || 0) + 1); };
  for (const p of props) {
    const types = Object.entries(TYPES).filter(([, t]) => t.types.includes(p.propertyType)).map(([k]) => k);
    for (const op of Object.keys(OPS) as OpSlug[]) {
      if (!isOp(p, op)) continue;
      bump({ op, type: null, zone: null });
      for (const type of types) bump({ op, type, zone: null });
      for (const z of zonesOf(p)) {
        bump({ op, type: null, zone: z.slug });
        for (const type of types) bump({ op, type, zone: z.slug });
      }
    }
  }
  return [...counts.entries()]
    .map(([path, count]) => ({ ...parseLanding(path.slice(1).split("/"))!, count }))
    .filter((l) => isIndexableLanding(l, l.count, recent))
    .sort((a, b) => b.count - a.count);
}

// "PH Solok", "P.H. Lov San Francisco", "en PH Hill Point" → true; "PH con piscina", "en un PH" → false.
// MLS listings that name their building are always indexed: they rank for the building's name.
export const PH_STOP = new Set(["con", "de", "del", "en", "el", "la", "los", "las", "frente", "cerca", "ubicado", "nuevo", "moderno", "amoblado", "a", "al", "y", "para", "sin", "full", "venta", "alquiler", "in", "with", "for", "near", "sale", "rent"]);
export function isNamedPH(title: string | null | undefined): boolean {
  if (!title) return false;
  const re = /(?:^|[^\p{L}])[Pp]\.?\s?[Hh]\.?\s+["“']?(\S+)/gu;
  for (const m of title.matchAll(re)) {
    const word = m[1].replace(/[^\p{L}\p{N}]/gu, "");
    if (word && /^[\p{Lu}\p{N}]/u.test(word) && !PH_STOP.has(word.toLowerCase())) return true;
  }
  return false;
}

// MLS listings that already get visits from Google (Search Console, Nov 25 – Dec 22, 2026): stay indexed regardless of quality.
const MLS_WITH_TRAFFIC = new Set(["mls25446", "mls25912", "mls25133", "mls26131", "mls25645", "mls25618", "mls25661"]);
const MIN_MLS_PHOTOS = 5;
const MIN_MLS_DESCRIPTION = 300; // characters

export interface IndexInput {
  id: string; title: string | null; status?: string | null; sector: string | null; city: string | null;
  salePrice: number | null; rentPrice: number | null; photoCount: number; descriptionLength: number;
}

/**
 * Single rule for "may Google index this listing page?", used by the page's robots tag and the sitemap.
 * Own listings: while available. MLS listings (also published by other brokers): only complete ones — price,
 * zone, photos and a real description — plus those that name their PH or already get visits.
 * Decided by Edgar on 2026-12-24 (option B of the SEO report).
 */
export function isIndexableListing(p: IndexInput): boolean {
  if (!/^mls\d+$/.test(p.id)) return !p.status || p.status === "DISPONIBLE";
  if (isNamedPH(p.title) || MLS_WITH_TRAFFIC.has(p.id)) return true;
  return ((p.salePrice ?? 0) > 0 || (p.rentPrice ?? 0) > 0) && !!(p.sector || p.city) &&
    p.photoCount >= MIN_MLS_PHOTOS && p.descriptionLength >= MIN_MLS_DESCRIPTION;
}

export interface ZonePrice { slug: string; name: string; count: number; min: number; median: number; perM2: number | null }

export function medianOf(values: number[]): number | null {
  if (!values.length) return null;
  const v = [...values].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** Asking prices by zone from the current listings; zones with fewer than `minCount` priced listings are left out. */
export function zonePrices(list: PortalProperty[], op: OpSlug, minCount = 5): ZonePrice[] {
  const zones = new Map<string, { price: number; area: number | null }[]>();
  for (const p of list) {
    const price = op === "alquiler" ? p.rentPrice : p.salePrice;
    if (!price || price <= 0 || p.currency === "EUR") continue;
    for (const z of zonesOf(p)) zones.set(z.slug, [...(zones.get(z.slug) || []), { price, area: p.area && p.area > 0 ? p.area : null }]);
  }
  return [...zones.entries()].filter(([, v]) => v.length >= minCount)
    .map(([slug, v]) => {
      const perM2 = v.filter((x) => x.area).map((x) => x.price / x.area!);
      return {
        slug, name: zoneName(list, slug) || slug, count: v.length,
        min: Math.min(...v.map((x) => x.price)), median: medianOf(v.map((x) => x.price))!,
        perM2: perM2.length >= minCount ? medianOf(perM2) : null,
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
