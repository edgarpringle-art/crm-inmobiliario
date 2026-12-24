"use client";

import { useEffect, useRef, useState } from "react";
import { SERIF } from "./brand";
import { tr, type Lang } from "./i18n";
import { IconArrow } from "./icons";

export interface ReviewCard { name: string; stars: number; text: string; translated: boolean }

const LONG_TEXT = 190; // characters; longer reviews are folded so the cards stay small

const Star = ({ on }: { on: boolean }) => (
  <svg className={`w-4 h-4 ${on ? "text-[#B8945F]" : "text-[#E4D9C6]"}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" />
  </svg>
);

function Card({ review: r, lang }: { review: ReviewCard; lang: Lang }) {
  const t = tr(lang).reviews;
  const [open, setOpen] = useState(false);
  const long = r.text.length > LONG_TEXT;
  return (
    <figure className="h-full bg-white rounded-3xl border border-[#E9E0D0] p-6 flex flex-col">
      <div className="flex gap-0.5" role="img" aria-label={t.stars(r.stars)}>
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} on={n <= r.stars} />)}
      </div>
      <div className="mt-4 flex-1">
        <blockquote className={`text-[15px] text-[#4A4238] leading-relaxed whitespace-pre-line ${!long ? "" : open ? "max-h-72 overflow-y-auto pr-2" : "line-clamp-5"}`} tabIndex={long && open ? 0 : undefined}>“{r.text}”</blockquote>
        {long && (
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 py-1 text-sm font-semibold text-[#7A5D32] hover:text-[#1E1A15]">
            {open ? t.less : t.more}
          </button>
        )}
      </div>
      <figcaption className="mt-5">
        <span className="block text-base text-[#1E1A15]" style={SERIF}>{r.name}</span>
        <span className="block text-xs text-[#6B6155] mt-0.5">{r.translated ? t.sourceTranslated : t.source}</span>
      </figcaption>
    </figure>
  );
}

export default function ReviewsCarousel({ reviews, lang }: { reviews: ReviewCard[]; lang: Lang }) {
  const t = tr(lang).reviews;
  const track = useRef<HTMLUListElement>(null);
  const [scrollable, setScrollable] = useState(false);

  // The arrows only show when the cards don't all fit.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScrollable(el.scrollWidth > el.clientWidth + 4));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function move(dir: 1 | -1) {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const max = el.scrollWidth - el.clientWidth;
    const step = card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    // Past either end it goes around.
    const left = dir === 1 && el.scrollLeft >= max - 4 ? 0 : dir === -1 && el.scrollLeft <= 4 ? max : el.scrollLeft + dir * step;
    el.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  const arrow = "w-11 h-11 rounded-full border border-[#E4D9C6] bg-white text-[#1E1A15] flex items-center justify-center transition-colors hover:border-[#B8945F] hover:text-[#8A6A3A]";
  // w-0 min-w-full: the row of cards must not widen the page on phones.
  return (
    <div role="region" aria-roledescription="carousel" aria-label={t.title} className="mt-10 w-0 min-w-full">
      <ul ref={track} tabIndex={0} className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {reviews.map((r) => (
          <li key={r.name} className="snap-start shrink-0 w-[85%] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
            <Card review={r} lang={lang} />
          </li>
        ))}
      </ul>
      {scrollable && (
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => move(-1)} aria-label={t.prev} className={arrow}><IconArrow className="w-4 h-4 rotate-180" /></button>
          <button onClick={() => move(1)} aria-label={t.next} className={arrow}><IconArrow /></button>
        </div>
      )}
    </div>
  );
}
