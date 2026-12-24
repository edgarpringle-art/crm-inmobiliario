import Link from "next/link";
import PortalHeader from "./PortalHeader";
import PortalFooter from "./PortalFooter";
import PropertyCard from "./PropertyCard";
import { SANS, SERIF, portalHref, waLink, type PortalProperty } from "./brand";
import { IconWA } from "./icons";
import { tr, type Lang } from "./i18n";

// A listing that left the market: says so, and offers similar ones from the same area.
export default function UnavailableListing({ heading, similar, more, lang, portal }: {
  heading: string; similar: PortalProperty[]; more: { path: string; label: string }; lang: Lang; portal: boolean;
}) {
  const t = tr(lang).unavailable;
  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1E1A15]" style={SANS}>
      <PortalHeader portal={portal} lang={lang} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white rounded-2xl border border-[#E9E0D0] p-6 sm:p-10">
          <p className="inline-block bg-[#1E1A15] text-white text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-[0.15em]">{t.badge}</p>
          <h1 className="mt-4 text-2xl sm:text-4xl leading-tight" style={SERIF}>{heading}</h1>
          <p className="mt-4 text-[#4A4238] leading-relaxed max-w-2xl">{t.text}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={waLink(t.waMsg(heading))} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1EBE5A] text-white font-semibold px-6 py-3.5 rounded-full text-xs uppercase tracking-[0.15em] transition-colors">
              <IconWA /> {t.wa}
            </a>
            <Link href={portalHref(more.path, portal, lang)}
              className="inline-flex items-center border border-[#1E1A15] px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#1E1A15] hover:text-white transition-colors">
              {more.label}
            </Link>
          </div>
        </div>
        {similar.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl mb-6" style={SERIF}>{t.similar}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {similar.map((p) => <PropertyCard key={p.id} p={p} lang={lang} />)}
            </div>
          </section>
        )}
      </main>
      <PortalFooter portal={portal} lang={lang} />
    </div>
  );
}
