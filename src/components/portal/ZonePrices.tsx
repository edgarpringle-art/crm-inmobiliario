import Link from "next/link";
import { SERIF, portalHref } from "./brand";
import { tr, type Lang } from "./i18n";
import { landingPath, medianOf, zonePrices, type Landing } from "./seo";
import type { PortalProperty } from "./brand";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

// Asking prices by zone, computed from the listings on the site. Works for any type page (/venta/terrenos, /venta/casas…).
export default function ZonePrices({ list, landing, what, lang, portal }: {
  list: PortalProperty[]; landing: Landing; what: string; lang: Lang; portal: boolean;
}) {
  const t = tr(lang).landing.prices;
  const rows = zonePrices(list, landing.op).slice(0, 12);
  if (!rows.length) return null;
  const withM2 = rows.some((r) => r.perM2 != null);
  const all = medianOf(list.map((p) => (landing.op === "alquiler" ? p.rentPrice : p.salePrice)).filter((n): n is number => !!n && n > 0));
  const th = "px-4 py-3 font-semibold text-left whitespace-nowrap";
  const td = "px-4 py-3 whitespace-nowrap";
  return (
    <section className="mt-14">
      <h2 className="text-2xl mb-3" style={SERIF}>{t.title(what)}</h2>
      <p className="text-[#4A4238] leading-relaxed mb-5 max-w-3xl">{t.intro(all ? money(all) : null)}</p>
      <div className="w-0 min-w-full overflow-x-auto rounded-2xl border border-[#E9E0D0] bg-white">
        <table className="w-full text-sm text-[#4A4238]">
          <thead className="bg-[#F3ECDF] text-xs uppercase tracking-[0.12em] text-[#8A6A3A]">
            <tr>
              <th scope="col" className={th}>{t.zone}</th><th scope="col" className={th}>{t.count}</th>
              <th scope="col" className={th}>{t.min}</th><th scope="col" className={th}>{t.median}</th>
              {withM2 && <th scope="col" className={th}>{t.perM2}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} className="border-t border-[#EFE6D6]">
                <th scope="row" className={`${td} text-left font-medium`}>
                  <Link href={portalHref(landingPath({ ...landing, zone: r.slug }), portal, lang)} className="text-[#1E1A15] underline decoration-[#D9BE8F] underline-offset-4 hover:text-[#8A6A3A]">{r.name}</Link>
                </th>
                <td className={td}>{r.count}</td><td className={td}>{money(r.min)}</td>
                <td className={`${td} font-medium text-[#1E1A15]`}>{money(r.median)}</td>
                {withM2 && <td className={td}>{r.perM2 != null ? (r.perM2 < 10 ? `$${r.perM2.toFixed(2)}` : money(r.perM2)) : "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#6B6155] mt-3">{t.note}</p>
    </section>
  );
}
