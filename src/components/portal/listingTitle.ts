// Search titles for listing pages: "PH Solok: apartamento en venta, 2 rec. · $250,000".
import type { Lang } from "./i18n";
import { PH_STOP, slugify } from "./seo";

export interface TitleInput {
  title: string; propertyType: string; operationType: string;
  sector: string | null; city: string | null;
  salePrice: number | null; rentPrice: number | null; salePriceMax?: number | null; currency: string;
  bedrooms: number | null; buildingName?: unknown;
}

const SYMBOLS: Record<string, string> = { USD: "$", PAB: "B/.", EUR: "€" };
/** "$192,000" — search results never show cents. */
export const plainPrice = (n: number, currency = "USD") => `${SYMBOLS[currency] || `${currency} `}${Math.round(n).toLocaleString("en-US")}`;

/** Place names without repeats: ["San Francisco", "San Francisco, Panamá"] → ["San Francisco", "Panamá"]. */
export function uniquePlaces(parts: (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (const raw of parts) for (const x of (raw || "").split(",").map((s) => s.trim())) {
    if (x && !out.some((y) => slugify(y) === slugify(x))) out.push(x);
  }
  return out;
}

const CONNECTORS = new Set(["de", "del", "la", "las", "los", "el", "of", "the", "on", "by", "at", "&", "y", "and"]);
const END = new Set([...PH_STOP, "vendo", "alquilo", "vende", "vente", "alquila", "amueblado", "amoblada", "amueblada", "remodelado", "remodelada", "estrenar",
  "piso", "vista", "apartamento", "apto", "casa", "penthouse", "estudio", "recámaras", "recamaras", "exclusivo", "exclusiva", "se", "oportunidad", "semi", "o"]);
for (const c of CONNECTORS) END.delete(c);

// Projects people search by name whose listings don't write "PH". Add new ones here.
const KNOWN_PROJECTS = ["Foresta", "Azure", "Nuovo", "Ocean Pearl", "Ocean Waves", "Bijao", "Valle Escondido", "Boquete Canyon Village",
  "Boquete Country Club", "Costa Blanca Golf", "Hermosa Bay", "Coronado Bay", "Fontanella del Mar", "Rancho Santa Fe", "Andromeda Estates"];
const NOT_A_NAME = /^(privad[oa]|cerrad[oa]|exclusiv[oa]|residencial|torres?|towers?|nuev[oa])$/i;
const capitalize = (s: string) => s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a: string, c: string) => a + c.toUpperCase());

/** Building or project named in the title ("PH Solok", "Residencial Aragón"), or the MLS building field. */
export function projectName(p: Pick<TitleInput, "title" | "sector" | "city" | "buildingName">): string | null {
  const places = uniquePlaces([p.sector, p.city]).map(slugify);
  const m = p.title.match(/(?:^|[^\p{L}])(P\.?\s?H\.?|Residencial|Urbanizaci[oó]n)\s+["“'‘]?([^,;:|()–—"”/·*+]+)/iu);
  if (m) {
    const words: string[] = [];
    for (const w of m[2].replace(/(\p{L})-(?=\p{Lu})/gu, "$1 - ").trim().split(/\s+/)) {
      const lw = w.toLowerCase().replace(/[.!]+$/, "");
      if (END.has(lw) || w === "-" || words.length >= 6) break;
      if (!CONNECTORS.has(lw) && !/^[\p{Lu}\p{N}]/u.test(w)) break;
      words.push(w.replace(/[.!]+$/, ""));
    }
    while (words.length && CONNECTORS.has(words[words.length - 1].toLowerCase())) words.pop();
    // "PH Frisco Real San Francisco" → drop the trailing neighborhood (but keep "Terrazas de San Francisco").
    for (let n = words.length - 1; n >= 1; n--) {
      if (words.length - n === 1 && NOT_A_NAME.test(words[0])) continue;
      if (places.includes(slugify(words.slice(-n).join(" "))) && !CONNECTORS.has(words[words.length - n - 1].toLowerCase())) { words.splice(-n); break; }
    }
    if (words.length && !(words.length === 1 && NOT_A_NAME.test(words[0])) && !CONNECTORS.has(words[0].toLowerCase()) && /\p{L}/u.test(words.join(""))) {
      const kind = /^p/i.test(m[1]) ? "PH" : /^r/i.test(m[1]) ? "Residencial" : "Urbanización";
      const name = words.join(" ");
      return `${kind} ${name.length > 4 && name === name.toUpperCase() ? capitalize(name) : name}`;
    }
  }
  const known = KNOWN_PROJECTS.find((k) => `-${slugify(p.title)}-`.includes(`-${slugify(k)}-`));
  if (known) return known;
  const b = typeof p.buildingName === "string" ? p.buildingName.trim() : "";
  if (b.length >= 4 && b.length <= 40 && /\p{L}{3}/u.test(b) && !/^(n\/?a|no aplica|ninguno|otro)$/i.test(b) && !places.includes(slugify(b))) {
    const nice = b === b.toUpperCase() ? capitalize(b) : b;
    return nice.replace(/^p\.?\s?h\.?\s+/i, "PH ");
  }
  return null;
}

export const isStudio = (p: { bedrooms: number | null; propertyType: string }) => p.bedrooms === 0 && p.propertyType === "APARTAMENTO";

const T = {
  es: { sale: "en venta", rent: "en alquiler", both: "en venta o alquiler", studio: "estudio", beds: (n: number) => `${n} rec.`, mo: "/mes", from: "desde " },
  en: { sale: "for sale", rent: "for rent", both: "for sale or rent", studio: "studio", beds: (n: number) => `${n} bed`, mo: "/month", from: "from " },
};

/** "PH Solok: apartamento en venta, 2 rec." — also the H1 of the English page. */
export function listingHeading(p: TitleInput, lang: Lang, types: Record<string, string>): string {
  const t = T[lang];
  const first = uniquePlaces([p.sector, p.city])[0];
  const project = projectName(p);
  const zone = (first && slugify(first) === "panama" ? (lang === "en" ? "Panama City" : "Ciudad de Panamá") : first) || (lang === "en" ? "Panama" : "Panamá");
  const type = isStudio(p) ? t.studio : (types[p.propertyType] || types.OTRO).toLowerCase();
  const op = p.operationType === "ALQUILER" ? t.rent : p.operationType === "VENTA" ? t.sale : t.both;
  const rest = `${type} ${op}${p.bedrooms && p.bedrooms > 0 ? `, ${t.beds(p.bedrooms)}` : ""}`;
  // People search the building with its area ("ph lov san francisco"): add it when the title still fits.
  const withZone = project && first && !slugify(project).includes(slugify(first)) && `${project}, ${zone}: ${rest}`.length <= 54;
  return `${project ? (withZone ? `${project}, ${zone}` : project) : zone}: ${rest}`;
}

/** Sale price, or the monthly rent when it is not for sale. Zero counts as "no price". */
export function listingPrice(p: TitleInput, lang: Lang): string {
  const t = T[lang];
  if (p.salePrice && p.salePrice > 0 && p.operationType !== "ALQUILER") {
    return `${p.salePriceMax && p.salePriceMax > p.salePrice ? t.from : ""}${plainPrice(p.salePrice, p.currency)}`;
  }
  return p.rentPrice && p.rentPrice > 0 ? `${plainPrice(p.rentPrice, p.currency)}${t.mo}` : "";
}

export function listingTitle(p: TitleInput, lang: Lang, types: Record<string, string>): string {
  return [listingHeading(p, lang, types), listingPrice(p, lang)].filter(Boolean).join(" · ");
}
