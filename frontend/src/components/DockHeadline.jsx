import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export default function DockHeadline({
  title,
  intro,
  kicker = 'Wear Out',
  ctaTo = '/shirts/',
  ctaLabel = 'Shop New Arrivals',
  children,
}) {
  const sentinelRef = useRef(null);
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setDocked(!entry.isIntersecting && entry.boundingClientRect.top < 64);
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative">
      <section className="relative mx-auto max-w-4xl px-4 pb-2 pt-12 text-center">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#FF1F1F]">{kicker}</p>
        <h1
          className="mb-4 font-display text-3xl uppercase tracking-wider text-[#2B2B2B] md:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          {title}
        </h1>
        {intro && <p className="text-sm leading-relaxed text-[#2B2B2B]/70 md:text-base">{intro}</p>}
        <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />
      </section>

      <div className="pointer-events-none sticky top-16 z-40 h-0" aria-hidden={!docked}>
        <div
          className={`border-b border-[#FF1F1F]/25 bg-[#2B2B2B]/95 text-[#E8E8E8] shadow-[0_10px_26px_rgba(0,0,0,0.18)] backdrop-blur transition-all duration-300 ease-out ${
            docked ? 'pointer-events-auto translate-y-0 opacity-100' : '-translate-y-3 opacity-0'
          }`}
        >
          <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-4 px-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF1F1F] sm:block" aria-hidden="true" />
              <span className="truncate text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E8E8E8]/60">
                {kicker}
              </span>
              <span className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />
              <p className="truncate font-display text-sm uppercase tracking-[0.16em] text-[#F4F1EB] md:text-base">
                {title}
              </p>
            </div>
            <Link
              to={ctaTo}
              tabIndex={docked ? undefined : -1}
              className="wo-underline shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8E8E8] transition-colors hover:text-white"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
