import { tr, type Lang } from "./i18n";
import SectionTitle from "./SectionTitle";
import ReviewsCarousel from "./ReviewsCarousel";

// Client reviews copied word for word from our Google Business Profile. To add one, append it here.
// Only real clients: never team members, and never edit the text
// (only emojis that older computers show as an empty box are left out).
// `translated`: the languages whose text is our translation (the card says so).
interface Review { name: string; stars: number; es: string; en: string; translated?: Lang[] }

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
  return list.slice(0, SHOWN);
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
