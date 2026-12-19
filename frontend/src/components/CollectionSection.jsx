import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';
import { bannerUrl } from '../lib/img';

const SPEED = 35;
const MIN_COPIES = 4;

export default function CollectionSection({
  image,
  label,
  title,
  buttons = [],
  products = [],
  viewAllHref,
}) {
  const rowRef = useRef(null);
  const pausedRef = useRef(false);
  const posRef = useRef(0);
  const [copies, setCopies] = useState(MIN_COPIES);

  const loopItems = viewAllHref ? [...products, 'view-all'] : [...products];

  useEffect(() => {
    const el = rowRef.current;
    if (!el || !products.length) return;
    const setLength = loopItems.length;

    const check = () => {
      const kids = el.children;
      if (kids.length <= setLength) return;
      const loopWidth = kids[setLength].offsetLeft - kids[0].offsetLeft;
      if (loopWidth > 0) {
        const needed = Math.ceil(el.clientWidth / loopWidth) + 2;
        setCopies((c) => (needed > c ? needed : c));
      }
    };

    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [products.length, loopItems.length]);

  useEffect(() => {
    const el = rowRef.current;
    if (!el || !products.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const setLength = loopItems.length;
    let loop = 0;
    const measure = () => {
      const kids = el.children;
      if (kids.length > setLength) loop = kids[setLength].offsetLeft - kids[0].offsetLeft;
    };
    measure();
    window.addEventListener('resize', measure);

    let raf = 0;
    let last = performance.now();

    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (pausedRef.current) {
        posRef.current = el.scrollLeft;
      } else if (loop > 0) {
        posRef.current += SPEED * dt;
        if (posRef.current >= loop) posRef.current -= loop * Math.floor(posRef.current / loop);
        el.scrollLeft = posRef.current;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [loopItems.length, products.length, copies]);

  const scroll = (dir) => {
    const el = rowRef.current;
    if (!el) return;
    posRef.current = el.scrollLeft + dir * el.clientWidth * 0.8;
    el.scrollLeft = posRef.current;
  };

  const strip = [];
  for (let c = 0; c < copies; c++) {
    loopItems.forEach((item, j) => strip.push({ item, key: `${c}-${j}`, hidden: c > 0 }));
  }

  return (
    <section className="py-10 md:py-14 bg-mist">
      <div className="relative w-full h-[280px] sm:h-[380px] lg:h-[480px] overflow-hidden bg-[#2B2B2B]">
        {image ? (
          <img
            src={bannerUrl(image)}
            alt={`${title} collection`}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2B2B2B]/85 via-[#2B2B2B]/45 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_90%_at_88%_60%,rgba(255,31,31,0.28),transparent_60%)]" />
        <div className="absolute bottom-0 left-0 right-0 p-6 md:px-14 md:pb-10">
          {label && (
            <span className="inline-block text-[#E8E8E8] text-[10px] uppercase tracking-[0.3em] mb-3 border border-[#E8E8E8]/40 px-3 py-1">
              {label}
            </span>
          )}
          <h2 className="text-[#E8E8E8] text-2xl md:text-4xl font-bold uppercase tracking-tighter leading-none mb-5">
            {title}
          </h2>
          <div className="flex flex-wrap gap-2">
            {buttons.map((b) => (
              <Link
                key={b.to + b.label}
                to={b.to}
                className="px-5 py-2.5 bg-[#FF1F1F] border border-[#FF1F1F] text-white text-[10px] uppercase tracking-[0.2em] font-medium hover:bg-[#CC0000] hover:border-[#CC0000] transition-colors duration-200"
              >
                {b.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

        <div
          className="relative mt-4 min-w-0"
        onMouseEnter={() => (pausedRef.current = true)}
        onMouseLeave={() => (pausedRef.current = false)}
        onTouchStart={() => (pausedRef.current = true)}
        onTouchEnd={() => (pausedRef.current = false)}
      >
        <div
          ref={rowRef}
          className="flex gap-4 overflow-x-auto no-scrollbar overscroll-x-contain px-4 md:px-6"
          onScroll={() => {
            if (pausedRef.current) posRef.current = rowRef.current.scrollLeft;
          }}
        >
          {strip.map(({ item, key, hidden }) => {
            if (item === 'view-all') {
              return (
                <Link
                  key={key}
                  to={viewAllHref}
                  aria-hidden={hidden ? 'true' : undefined}
                  tabIndex={hidden ? -1 : undefined}
                  className="shrink-0 w-[46%] sm:w-[220px] lg:w-[240px] flex flex-col items-center justify-center gap-3 bg-white border border-[#E8E8E8] hover:border-[#FF1F1F]/40 hover:shadow-[0_0_15px_rgba(255,31,31,0.15)] transition-all duration-200 min-h-[320px]"
                >
                  <span className="text-[#FF1F1F] text-2xl">→</span>
                  <span className="text-[#2B2B2B] text-[10px] uppercase tracking-[0.2em] px-4 text-center">
                    View all {products.length} products
                  </span>
                </Link>
              );
            }
            return (
              <div
                key={key}
                aria-hidden={hidden ? 'true' : undefined}
                className="shrink-0 w-[46%] sm:w-[220px] lg:w-[240px]"
              >
                <ProductCard product={item} />
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 mt-4 px-4 md:px-6">
          <button
            onClick={() => scroll(-1)}
            className="w-10 h-10 bg-white border border-[#2B2B2B]/20 flex items-center justify-center text-[#2B2B2B] hover:bg-[#FF1F1F] hover:border-[#FF1F1F] hover:text-white transition-colors duration-200"
            aria-label="Scroll left"
          >
            ←
          </button>
          <button
            onClick={() => scroll(1)}
            className="w-10 h-10 bg-white border border-[#2B2B2B]/20 flex items-center justify-center text-[#2B2B2B] hover:bg-[#FF1F1F] hover:border-[#FF1F1F] hover:text-white transition-colors duration-200"
            aria-label="Scroll right"
          >
            →
          </button>
        </div>
      </div>
    </section>
  );
}
