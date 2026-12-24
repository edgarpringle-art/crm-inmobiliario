import { tr, type Lang } from "./i18n";
import SectionTitle from "./SectionTitle";
import ReviewsCarousel from "./ReviewsCarousel";

// Client reviews copied word for word from our Google Business Profile. To add one, append it here.
// Only real clients: never team members, and never edit the text
// (only emojis that older computers show as an empty box are left out).
// `translated`: the languages whose text is our translation (the card says so).
// `couple`: reviews from the same household; only one of them is shown at a time.
interface Review { name: string; stars: number; es: string; en: string; translated?: Lang[]; couple?: string }

const REVIEWS: Review[] = [
  {
    name: "Marie Mays",
    stars: 5,
    es: "¡Tuvimos una experiencia maravillosa trabajando con Edgar P. en Panamainmo! Nos ayudó a encontrar una hermosa casa cerca del mar e hizo que todo el proceso fuera fácil y sin estrés. ¡Recomendamos ampliamente a Edgar para ayudarles a encontrar su próximo hogar!",
    en: "We had a wonderful experience working with Edgar P. at Panamainmo! He helped us find a beautiful home close to the ocean and made the whole process easy and stress-free. We highly recommend Edgar for your home-finding needs!",
  },
  {
    name: "Lee and Clarissa Smith",
    stars: 5,
    es: "¡Edgar y su equipo hicieron que nuestra búsqueda de vivienda en Panamá fuera una gran experiencia! Fueron profesionales, serviciales e increíblemente pacientes durante todo el proceso. Nos mostraron varias propiedades y de verdad querían asegurarse de que encontráramos la adecuada. Quedamos muy contentos con el apartamento que elegimos. Seguimos refiriendo a Edgar a amigos y a otras personas que se mudan a Panamá porque sabemos que estarán en buenas manos. ¡Muy recomendado!",
    en: "Edgar and his team made our housing search in Panama a great experience! They were professional, accommodating, and incredibly patient throughout the process. They showed us several properties and genuinely wanted to make sure we found the right fit. We were very happy with the apartment we selected. We continue to refer friends and others relocating to Panama to Edgar because we know they’ll be in good hands. Highly recommend!",
    translated: ["es"],
    couple: "smith",
  },
  {
    name: "Clarissa Smith",
    stars: 5,
    es: `¡Tuvimos una experiencia excepcional trabajando con Edgar y su equipo! De principio a fin fueron profesionales, pacientes y estuvieron genuinamente comprometidos con que encontráramos el hogar adecuado. Dedicaron innumerables días a mostrarnos distintas propiedades, se tomaron el tiempo de entender lo que buscábamos y se aseguraron de que quedáramos completamente contentos con nuestra elección final.

Al final encontramos un hermoso apartamento de dos recámaras y tres baños en un edificio alto en Obarrio, y no podríamos estar más felices con nuestra elección. Lo que más destacó fue que Edgar y su equipo nunca nos hicieron sentir apurados ni presionados. Su prioridad era asegurarse de que encontráramos un lugar que de verdad cubriera nuestras necesidades.

Incluso después de nuestra experiencia, seguimos recomendando a Edgar y a su equipo a otras personas que buscan vivienda en Panamá. Eso por sí solo dice mucho del nivel de servicio que brindaron. Si buscas un hogar en Panamá y quieres un equipo profesional, atento, que responda y que esté genuinamente interesado en ayudarte a encontrar el lugar adecuado, ¡recomendamos ampliamente a Edgar y su equipo!

¡Gracias, Edgar, por hacer que una parte tan importante de nuestra mudanza fuera una gran experiencia!`,
    en: `We had an outstanding experience working with Edgar and his team! From start to finish, they were professional, patient, and genuinely committed to making sure we found the right home. They spent countless days showing us different properties, taking the time to understand what we were looking for, and ensuring we were completely happy with our final selection.

We ultimately found a beautiful two-bedroom, three-bathroom apartment in a high-rise in Obarrio, and we couldn’t have been happier with our choice. What stood out most was that Edgar and his team never made us feel rushed or pressured. Their priority was making sure we found a place that truly met our needs.

Even after our experience, we continue to recommend Edgar and his team to others looking for housing in Panama. That alone speaks volumes about the level of service they provided. If you’re searching for a home in Panama and want a team that is professional, attentive, responsive, and genuinely invested in helping you find the right place, we highly recommend Edgar and his team!

Thank you, Edgar, for making such an important part of our relocation experience a great one!`,
    translated: ["es"],
    couple: "smith",
  },
  {
    name: "Yolanda Curry",
    stars: 5,
    es: "Disfrutamos mucho trabajar con Edgar y nos encanta el hogar que nos ayudó a encontrar.",
    en: "We truly enjoyed working with Edgar and love the home he helped us find.",
    translated: ["es"],
  },
  {
    name: "Mike Natera",
    stars: 5,
    es: "muy productivo y profesional",
    en: "very productive and professional",
    translated: ["es"],
  },
  {
    name: "Pedro Ignacio González",
    stars: 5,
    es: "Excelente atención! Seriedad y sinceridad durante todo mi proceso de alquiler de vivienda. 👍🏽",
    en: "Excellent service! Professionalism and honesty throughout my entire home rental process. 👍🏽",
    translated: ["en"],
  },
  {
    name: "Brandon Espinosa",
    stars: 5,
    es: "Excelente profesional",
    en: "Excellent professional",
    translated: ["en"],
  },
];

const SHOWN = 5;

/** Random pick on every visit (Fisher–Yates). Runs on the server, so the browser gets a fixed order. */
function pickReviews(): Review[] {
  const list = [...REVIEWS];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const seen = new Set<string>();
  return list.filter((r) => !r.couple || (!seen.has(r.couple) && seen.add(r.couple))).slice(0, SHOWN);
}

export default function Reviews({ lang }: { lang: Lang }) {
  const t = tr(lang).reviews;
  const cards = pickReviews().map((r) => ({ name: r.name, stars: r.stars, text: r[lang], translated: !!r.translated?.includes(lang) }));
  return (
    <section className="px-4 sm:px-6 pt-16 sm:pt-20">
      <div className="mx-auto max-w-6xl">
        <SectionTitle eyebrow={t.eyebrow} title={t.title} />
        <ReviewsCarousel reviews={cards} lang={lang} />
      </div>
    </section>
  );
}
