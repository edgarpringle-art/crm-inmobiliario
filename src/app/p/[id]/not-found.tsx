import Link from "next/link";
import PortalHeader from "@/components/portal/PortalHeader";
import PortalFooter from "@/components/portal/PortalFooter";
import { SANS, SERIF, portalHref } from "@/components/portal/brand";
import { getLang, isPortalRequest } from "@/components/portal/portalHost";
import { tr } from "@/components/portal/i18n";

// 404 for listings that never existed or left the market more than 90 days ago.
export default async function ListingNotFound() {
  const portal = await isPortalRequest();
  const lang = await getLang();
  const t = tr(lang);
  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1E1A15]" style={SANS}>
      <PortalHeader portal={portal} lang={lang} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-3xl sm:text-4xl" style={SERIF}>{t.unavailable.badge}</h1>
        <p className="mt-4 text-[#4A4238] leading-relaxed">{t.unavailable.text}</p>
        <Link href={portalHref("/propiedades", portal, lang)}
          className="inline-flex mt-8 border border-[#1E1A15] px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#1E1A15] hover:text-white transition-colors">
          {t.footer.all}
        </Link>
      </main>
      <PortalFooter portal={portal} lang={lang} />
    </div>
  );
}
