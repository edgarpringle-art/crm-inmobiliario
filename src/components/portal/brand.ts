import type { Lang } from "./i18n";
// Shared brand data for the public portal (panamainmo.com).

export const BROKER = {
  phone: "50763183113",
  phoneDisplay: "+507 6318-3113",
  landline: "5073090166",
  landlineDisplay: "+507 309-0166 ext. 323",
  email: "edgar@panamainmo.com",
  legalEmail: "legal@panamainmo.com",
  instagram: "panamainmo.realestate",
  instagramUrl: "https://www.instagram.com/panamainmo.realestate",
  license: "PN5016",
  office: "PanamaInmo Real Estate & Legal Advisory",
  address: "P.H. Atrium, Calle 53 Este, Obarrio, Piso 26, Oficina 24",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("P.H. Atrium, Calle 53 Este, Obarrio, Panamá"),
};

/** Google Business Profile, where clients leave reviews. */
export const GOOGLE_PROFILE = "https://www.google.com/maps?cid=12895375221734353842";

/** Same profile, opening straight on the "write a review" box (asks for a Google sign-in). */
export const GOOGLE_REVIEW = "https://g.page/r/CbKr2Qhxk_WyEBM/review";

export const waLink = (text?: string) =>
  `https://wa.me/${BROKER.phone}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

// Warm palette taken from the logo (gold) + cream/sand neutrals.
// ink #1E1A15 · cream #F7F2EA · sand #EDE3D2 · line #E4D9C6 · gold #B8945F · goldDark #8A6A3A · muted #6B6155
export const SERIF = { fontFamily: "'Cinzel', serif" } as const;
export const SANS = { fontFamily: "'Josefin Sans', sans-serif" } as const;

export const NAV = [
  { href: "/", key: "home" },
  { href: "/propiedades", key: "properties" },
  { href: "/proyectos", key: "projects" },
  { href: "/nosotros", key: "about" },
  { href: "/buscamos", key: "wanted" },
  { href: "/guias", key: "guides" },
  { href: "/contacto", key: "contact" },
] as const;

/** English pages live under /en (same paths); Spanish has no prefix. */
const withLang = (href: string, lang: Lang) => (lang === "en" ? (href === "/" ? "/en" : `/en${href}`) : href);

/** Clean path ("/servicios") → real href. On panamainmo.com it stays clean; on the CRM domain it lives under /catalogo. */
export function portalHref(path: string, portal: boolean, lang: Lang = "es"): string {
  if (portal) return withLang(path, lang);
  const [p, qs] = path.split("?");
  if (/^\/(venta|alquiler)(\/|$)/.test(p)) return withLang(`/catalogo/inmuebles${p}${qs ? `?${qs}` : ""}`, lang);
  return withLang(`${p === "/" ? "/catalogo" : `/catalogo${p}`}${qs ? `?${qs}` : ""}`, lang);
}

/** Public detail page of a listing in the given language. */
export const propertyHref = (id: string, lang: Lang = "es") => withLang(`/p/${id}`, lang);

export const typeLabel: Record<string, string> = {
  APARTAMENTO: "Apartamento", PENTHOUSE: "Penthouse", CASA: "Casa", VILLA: "Villa",
  PROYECTO: "Proyecto", LOCAL: "Local Comercial", OFICINA: "Oficina", TERRENO: "Terreno", NAVE: "Nave Industrial", OTRO: "Propiedad",
};

export const PROPERTY_TYPE_OPTIONS = [
  { value: "", label: "Todos los tipos" },
  { value: "APARTAMENTO", label: "Apartamento" },
  { value: "CASA", label: "Casa" },
  { value: "PROYECTO", label: "Proyecto" },
  { value: "PENTHOUSE", label: "Penthouse" },
  { value: "VILLA", label: "Villa" },
  { value: "LOCAL", label: "Local Comercial" },
  { value: "OFICINA", label: "Oficina" },
  { value: "TERRENO", label: "Terreno" },
  { value: "NAVE", label: "Nave Industrial" },
];

// Home category cards. Photo comes from a real listing of that type; these are fallbacks.
const u = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;
export const CATEGORIES = [
  { type: "APARTAMENTO", label: "Apartamentos", fallback: u("1545324418-cc1a3fa10c00") },
  { type: "CASA", label: "Casas", fallback: u("1600596542815-ffad4c1539a9") },
  { type: "PENTHOUSE", label: "Penthouses", fallback: u("1600607687939-ce8a6c25118c") },
  { type: "PROYECTO", label: "Proyectos", fallback: u("1460317442991-0ec209397118") },
  { type: "LOCAL", label: "Locales", fallback: u("1441986300917-64674bd600d8") },
  { type: "OFICINA", label: "Oficinas", fallback: u("1497366216548-37526070297c") },
  { type: "TERRENO", label: "Terrenos", fallback: u("1500382017468-9049fed747ef") },
];

export interface PortalProperty {
  id: string; title: string; propertyType: string; operationType: string;
  sector: string | null; city: string | null; state: string | null;
  salePrice: number | null; rentPrice: number | null; currency: string;
  area: number | null; bedrooms: number | null; bathrooms: number | null; parkingSpots: number | null;
  photos: string[];
  photoCount?: number;
  corregimiento?: string | null;
  source?: "own" | "mls";
  isNewProject?: boolean;
  developerName?: string | null;
  salePriceMax?: number | null;
  areaMax?: number | null;
}

/** Location fields of a listing; `n` = how many listings share it (for compact summaries). */
export type PlaceItem = Pick<PortalProperty, "state" | "city" | "sector" | "corregimiento"> & { n?: number };

/** Unique locations with counts — a compact stand-in for the full listing array. */
export function summarizePlaces(props: PortalProperty[]): PlaceItem[] {
  const m = new Map<string, PlaceItem & { n: number }>();
  for (const p of props) {
    const k = [p.state, p.city, p.corregimiento, p.sector].map(placeKey).join("|");
    const e = m.get(k) || { state: p.state, city: p.city, corregimiento: p.corregimiento ?? null, sector: p.sector, n: 0 };
    e.n++;
    m.set(k, e);
  }
  return [...m.values()];
}

export interface ZoneGroup { area: string; count: number; barrios: { name: string; count: number }[] }

/**
 * Zones as the MLS organizes them — Área (corregimiento) → Urb/Barrio — built from the listings
 * themselves, so every option has results. Own listings without a corregimiento group by district.
 */
export function buildZoneGroups(props: PlaceItem[]): ZoneGroup[] {
  const key = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const areas = new Map<string, { area: string; count: number; barrios: Map<string, { name: string; count: number }> }>();
  for (const p of props) {
    const area = (p.corregimiento || p.city || p.sector || "").trim();
    if (!area) continue;
    const a = areas.get(key(area)) || { area, count: 0, barrios: new Map() };
    a.count += p.n ?? 1;
    const barrio = (p.sector || "").trim();
    if (barrio && key(barrio) !== key(area)) {
      const b = a.barrios.get(key(barrio)) || { name: barrio, count: 0 };
      b.count += p.n ?? 1;
      a.barrios.set(key(barrio), b);
    }
    areas.set(key(area), a);
  }
  const byName = (x: { name?: string; area?: string }, y: { name?: string; area?: string }) =>
    (x.area || x.name || "").localeCompare(y.area || y.name || "", "es");
  return [...areas.values()]
    .map((a) => ({ area: a.area, count: a.count, barrios: [...a.barrios.values()].sort(byName) }))
    .sort(byName);
}

export interface PlaceNode { name: string; count: number }
export interface ProvinceNode extends PlaceNode { districts: PlaceNode[] }

export const placeKey = (s: string | null | undefined) =>
  (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** Provincia → Distrito from the listings themselves (only places that have properties), with counts. */
export function buildPlaceTree(props: PlaceItem[]): ProvinceNode[] {
  const provs = new Map<string, { name: string; count: number; districts: Map<string, PlaceNode> }>();
  for (const p of props) {
    if (!p.state) continue;
    const pk = placeKey(p.state);
    const prov = provs.get(pk) || { name: p.state, count: 0, districts: new Map() };
    prov.count += p.n ?? 1;
    if (p.city) {
      const dk = placeKey(p.city);
      const d = prov.districts.get(dk) || { name: p.city, count: 0 };
      d.count += p.n ?? 1;
      prov.districts.set(dk, d);
    }
    provs.set(pk, prov);
  }
  return [...provs.values()]
    .map((p) => ({ name: p.name, count: p.count, districts: [...p.districts.values()].sort((a, b) => a.name.localeCompare(b.name, "es")) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
}

/** Listings in a province / district (accent-insensitive). Empty filter = all. */
export function inPlace(p: PlaceItem, prov: string, dist: string): boolean {
  if (prov && placeKey(p.state) !== placeKey(prov)) return false;
  if (dist && placeKey(p.city) !== placeKey(dist)) return false;
  return true;
}

export function parsePhotos(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw as string[];
  if (typeof raw !== "string" || !raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}
