import Link from "next/link";
import { SERIF, portalHref, propertyHref, type PortalProperty } from "./brand";
import { tr, type Lang } from "./i18n";
import { TYPES, landingPath, zonesOf, type Landing } from "./seo";

// /venta/terrenos only: land to build on (areas with most lots) and the lowest-priced lots.
export default function LandExtras({ list, zones, lang, portal }: {
  list: PortalProperty[]; zones: (Landing & { name: string; count: number })[]; lang: Lang; portal: boolean;
}) {
  const t = tr(lang).landing;
  const cheapest = list.filter((p) => p.salePrice && p.salePrice > 0).sort((a, b) => a.salePrice! - b.salePrice!).slice(0, 6);
  return (
    <div className="mt-14 grid lg:grid-cols-2 gap-10 items-start">
      <section>
        <h2 className="text-2xl mb-3" style={SERIF}>{t.land.buildTitle}</h2>
        <p className="text-[#4A4238] leading-relaxed mb-3">{t.land.buildText}</p>
        <p className="text-[#4A4238] leading-relaxed mb-5">
          {t.land.guideText}{" "}
          <Link href={portalHref("/guias/titulo-de-propiedad-vs-derechos-posesorios", portal, lang)} className="text-[#8A6A3A] underline underline-offset-4 hover:text-[#1E1A15]">{t.land.guideLink}</Link>.
        </p>
        <div className="flex flex-wrap gap-2">
          {zones.slice(0, 8).map((z) => (
            <Link key={z.zone} href={portalHref(landingPath(z), portal, lang)} className="px-4 py-2 rounded-full bg-white border border-[#E9E0D0] text-sm hover:border-[#B8945F]">
              {t.title(TYPES.terrenos[lang], "venta", z.name).replace(/, Panam[aá]$/, "")} ({z.count})
            </Link>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-2xl mb-3" style={SERIF}>{t.land.cheapTitle}</h2>
        <ul className="bg-white rounded-2xl border border-[#E9E0D0] divide-y divide-[#EFE6D6]">
          {cheapest.map((p) => (
            <li key={p.id}>
              <Link href={propertyHref(p.id, lang)} className="flex items-baseline justify-between gap-4 px-5 py-3.5 hover:bg-[#FBF8F3]">
                <span className="min-w-0">
                  <span className="block text-[#1E1A15] leading-snug">{p.title}</span>
                  <span className="text-xs text-[#6B6155]">{[zonesOf(p)[0]?.name, p.area ? `${p.area.toLocaleString("en-US")} m²` : null].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="shrink-0 font-semibold text-[#1E1A15]">${Math.round(p.salePrice!).toLocaleString("en-US")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
