import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import QuickAddModal from './QuickAddModal';
import { getProductImages, imgUrl } from '../lib/img';
import { pricing } from '../lib/pricing';

const SPEED = 30;
const MAX_COPIES = 8;
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

function RailItem({ product, duplicate, onQuickAdd }) {
  const images = getProductImages(product);
  const image = images[0] || '';
  const pr = pricing(product);

  return (
    <div className="hr-item" aria-hidden={duplicate ? 'true' : undefined}>
      <svg className="hr-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M50 56 V36 C50 6 74 6 74 24 C74 31 69 34 63 32" fill="none" vectorEffect="non-scaling-stroke" />
        <path d="M50 56 L8 84 M50 56 L92 84 M8 84 H92" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="hr-swing group">
        <div className="hr-photo">
          <Link
            to={`/product/${product._id}/`}
            draggable={false}
            tabIndex={duplicate ? -1 : undefined}
            className="block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF1F1F]"
            aria-label={duplicate ? undefined : `View ${product.name}`}
          >
            {image ? (
              <img
                src={imgUrl(image, 520)}
                alt={product.name}
                loading="lazy"
                decoding="async"
                draggable={false}
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
                }}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-widest text-[#1c1b1a]/30">
                Wear Out
              </div>
            )}
          </Link>

          {pr.onSale && (
            <span className="pointer-events-none absolute left-2 top-2 z-10 bg-[#FF1F1F] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-white">
              −{pr.discountPct}%
            </span>
          )}

          {!product.inStock && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/70">
              <span className="text-[9px] uppercase tracking-[0.2em] text-[#1c1b1a]">Out of stock</span>
            </div>
          )}

          {product.inStock && (
            <button
              type="button"
              tabIndex={duplicate ? -1 : undefined}
              onClick={() => onQuickAdd(product)}
              className="hr-quick wo-toggle"
              aria-label={`Quick add ${product.name}`}
            >
              +
            </button>
          )}
        </div>

        <div className="mt-3 px-0.5">
          <p className="truncate text-[9px] uppercase tracking-[0.2em] text-[#1c1b1a]/45">{product.category}</p>
          <Link
            to={`/product/${product._id}/`}
            draggable={false}
            tabIndex={duplicate ? -1 : undefined}
            className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF1F1F]"
          >
            <h3 className="mt-0.5 line-clamp-2 text-[11px] font-semibold uppercase leading-tight tracking-wide text-[#1c1b1a] transition-colors group-hover:text-[#FF1F1F] md:text-xs">
              {product.name}
            </h3>
          </Link>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-xs font-semibold text-[#1c1b1a] md:text-sm">
              Rs {pr.current.toLocaleString()}
            </span>
            {pr.onSale && (
              <span className="text-[10px] text-[#1c1b1a]/35 line-through">
                Rs {pr.price.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HangingRail({
  products = [],
  title,
  label,
  viewAllHref,
  viewAllLabel,
  ctaTo,
  ctaLabel,
  compact = false,
  className = '',
}) {
  const reduced = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(REDUCED_QUERY).matches;
  }, []);

  const list = useMemo(() => products.filter(Boolean).slice(0, compact ? 12 : 24), [products, compact]);
  const [copies, setCopies] = useState(reduced ? 1 : 2);
  const [quickProduct, setQuickProduct] = useState(null);

  const scrollerRef = useRef(null);
  const trackRef = useRef(null);
  const setRefs = useRef([]);
  const posRef = useRef(0);
  const stateRef = useRef({ hover: false, focus: false, drag: false, touch: false, hold: false, visible: true });
  const suppressClickRef = useRef(false);
  const holdTimerRef = useRef(0);

  const pauseAuto = (ms = 550) => {
    stateRef.current.hold = true;
    window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      stateRef.current.hold = false;
    }, ms);
  };

  useEffect(() => {
    if (reduced) {
      setCopies(1);
      return undefined;
    }
    const el = scrollerRef.current;
    if (!el || list.length === 0) return undefined;

    const measure = () => {
      const first = setRefs.current[0];
      const second = setRefs.current[1];
      if (!first || !second) return;
      const loopWidth = second.offsetLeft - first.offsetLeft;
      if (loopWidth <= 0) return;
      const needed = Math.min(MAX_COPIES, Math.max(2, Math.ceil(el.clientWidth / loopWidth) + 1));
      setCopies((c) => (needed > c ? needed : c));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [list.length, copies, reduced]);

  useEffect(() => {
    if (reduced) return undefined;
    const el = scrollerRef.current;
    if (!el || list.length === 0) return undefined;

    let loop = 0;
    const measureLoop = () => {
      const first = setRefs.current[0];
      const second = setRefs.current[1];
      if (first && second) loop = second.offsetLeft - first.offsetLeft;
    };
    measureLoop();
    const ro = new ResizeObserver(measureLoop);
    ro.observe(el);
    window.addEventListener('resize', measureLoop);

    let raf = 0;
    let last = performance.now();

    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const s = stateRef.current;
      if (s.hover || s.focus || s.drag || s.touch || s.hold || !s.visible) {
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
      ro.disconnect();
      window.removeEventListener('resize', measureLoop);
    };
  }, [list.length, copies, reduced]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.visible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(
    () => () => {
      suppressClickRef.current = false;
      window.clearTimeout(holdTimerRef.current);
    },
    []
  );

  if (list.length === 0) return null;

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    const startX = e.clientX;
    const startScroll = el.scrollLeft;
    let moved = false;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        stateRef.current.drag = true;
        stateRef.current.hover = true;
      }
      if (moved) {
        ev.preventDefault();
        el.scrollLeft = startScroll - dx;
        posRef.current = el.scrollLeft;
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      stateRef.current.drag = false;
      stateRef.current.hover = false;
      if (moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 90);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const onClickCapture = (e) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const scrollCards = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    const first = trackRef.current?.querySelector('.hr-item');
    const step = first ? first.getBoundingClientRect().width + 16 : Math.min(240, el.clientWidth * 0.7);
    pauseAuto(reduced ? 80 : 600);
    el.scrollBy({ left: dir * step * 2, behavior: reduced ? 'auto' : 'smooth' });
  };

  const sets = Array.from({ length: Math.max(1, copies) });

  return (
    <section
      className={`hr-wrap relative overflow-hidden ${compact ? 'hr-compact' : ''} ${className}`}
      aria-label={title || 'Featured products'}
    >
      {title && (
        <div className="mx-auto mb-1 flex max-w-7xl items-end justify-between gap-4 px-4 pt-2 md:mb-2 md:px-6">
          <div>
            {label && (
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#FF1F1F]">{label}</p>
            )}
            <h2
              className={`font-display uppercase tracking-wider text-[#1c1b1a] ${
                compact ? 'text-2xl md:text-3xl' : 'text-3xl md:text-4xl'
              }`}
            >
              {title}
            </h2>
          </div>
          {ctaTo && (
            <Link
              to={ctaTo}
              className="wo-underline hidden pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1c1b1a]/70 transition-colors hover:text-[#FF1F1F] sm:inline-block"
            >
              {ctaLabel || 'Shop now'}
            </Link>
          )}
        </div>
      )}

      <div
        className="hr-rail relative"
        onMouseEnter={() => {
          stateRef.current.hover = true;
        }}
        onMouseLeave={() => {
          stateRef.current.hover = false;
        }}
        onTouchStart={() => {
          stateRef.current.touch = true;
        }}
        onTouchEnd={() => {
          stateRef.current.touch = false;
          pauseAuto(500);
        }}
        onTouchCancel={() => {
          stateRef.current.touch = false;
          pauseAuto(500);
        }}
        onFocusCapture={() => {
          stateRef.current.focus = true;
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) stateRef.current.focus = false;
        }}
      >
        <div className="hr-bar" aria-hidden="true" />

        <div
          ref={scrollerRef}
          className="hr-scroller no-scrollbar relative overflow-x-auto overscroll-x-contain px-4 md:px-6"
          onPointerDown={handlePointerDown}
          onClickCapture={onClickCapture}
          onDragStart={(e) => e.preventDefault()}
          aria-label={title ? `${title} products` : 'Featured products rail'}
        >
          <div ref={trackRef} className="hr-track flex w-max items-start">
            {sets.map((_, c) => (
              <div
                key={c}
                ref={(node) => {
                  setRefs.current[c] = node;
                }}
                className="hr-set flex shrink-0 items-start"
                aria-hidden={c > 0 ? 'true' : undefined}
              >
                {list.map((product) => (
                  <RailItem
                    key={`${c}-${product._id}`}
                    product={product}
                    duplicate={c > 0}
                    onQuickAdd={setQuickProduct}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-1 flex max-w-7xl items-center justify-between gap-4 px-4 pb-1 md:mt-2 md:px-6">
        <p className="hidden text-[9px] uppercase tracking-[0.24em] text-[#1c1b1a]/40 sm:block">
          Drag or swipe to browse
        </p>
        <div className="ml-auto flex items-center gap-2">
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="wo-underline mr-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1c1b1a]/70 transition-colors hover:text-[#FF1F1F]"
            >
              {viewAllLabel || `View all ${list.length} products`}
            </Link>
          )}
          <button
            type="button"
            className="wo-toggle hr-arrow"
            onClick={() => scrollCards(-1)}
            aria-label={`Scroll ${title || 'products'} left`}
          >
            ←
          </button>
          <button
            type="button"
            className="wo-toggle hr-arrow"
            onClick={() => scrollCards(1)}
            aria-label={`Scroll ${title || 'products'} right`}
          >
            →
          </button>
        </div>
      </div>

      <QuickAddModal isOpen={Boolean(quickProduct)} product={quickProduct} onClose={() => setQuickProduct(null)} />
    </section>
  );
}
