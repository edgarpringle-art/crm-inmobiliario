import { SERIF } from "./brand";
import { tr, type Lang } from "./i18n";
import { IconArrow } from "./icons";
import SectionTitle from "./SectionTitle";

// Client reviews copied word for word from our Google Business Profile. To add one, append it here.
// Only real clients: never team members, and never edit the text.
// `translated`: the languages whose text is our translation (the card says so).
interface Review { name: string; stars: number; es: string; en: string; translated?: Lang[] }

const GOOGLE_PROFILE = "https://www.google.com/maps?cid=12895375221734353842";

const REVIEWS: Review[] = [
  {
    name: "Marie Mays",
    stars: 5,
    es: "¡Tuvimos una experiencia maravillosa trabajando con Edgar P. en Panamainmo! Nos ayudó a encontrar una hermosa casa cerca del mar e hizo que todo el proceso fuera fácil y sin estrés. ¡Recomendamos ampliamente a Edgar para ayudarles a encontrar su próximo hogar!",
    en: "We had a wonderful experience working with Edgar P. at Panamainmo! He helped us find a beautiful home close to the ocean and made the whole process easy and stress-free. We highly recommend Edgar for your home-finding needs!",
  },
];

const Star = ({ on }: { on: boolean }) => (
  <svg className={`w-5 h-5 ${on ? "text-[#B8945F]" : "text-[#E4D9C6]"}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" />
  </svg>
);

export default function Reviews({ lang }: { lang: Lang }) {
  const t = tr(lang).reviews;
  const single = REVIEWS.length === 1;
  const cols = REVIEWS.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";
  return (
    <section className="px-4 sm:px-6 pt-16 sm:pt-20">
      <div className={`mx-auto ${single ? "max-w-3xl" : "max-w-6xl"}`}>
        <SectionTitle eyebrow={t.eyebrow} title={t.title} />
        <div className={`mt-10 grid gap-5 ${single ? "" : cols}`}>
          {REVIEWS.map((r) => (
            <figure key={r.name} data-reveal
              className={`bg-white rounded-3xl border border-[#E9E0D0] flex flex-col ${single ? "items-center text-center p-8 sm:p-12" : "p-7"}`}>
              <div className="flex gap-1" role="img" aria-label={t.stars(r.stars)}>
                {[1, 2, 3, 4, 5].map((n) => <Star key={n} on={n <= r.stars} />)}
              </div>
              <blockquote className={`mt-5 text-[#4A4238] leading-relaxed ${single ? "text-lg sm:text-xl" : "text-base flex-1"}`}>
                “{r[lang]}”
              </blockquote>
              <figcaption className="mt-6">
                <span className="block text-lg text-[#1E1A15]" style={SERIF}>{r.name}</span>
                <span className="block text-sm text-[#6B6155] mt-0.5">{r.translated?.includes(lang) ? t.sourceTranslated : t.source}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-8 text-center">
          <a href={GOOGLE_PROFILE} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#1E1A15] border-b border-[#B8945F] pb-1 hover:text-[#8A6A3A]">
            {t.link} <IconArrow />
          </a>
        </p>
      </div>
    </section>
  );
}
