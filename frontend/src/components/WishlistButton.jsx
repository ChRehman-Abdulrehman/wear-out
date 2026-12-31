import { useEffect, useId, useRef } from 'react';
import toast from 'react-hot-toast';
import gsap from 'gsap';
import { useWishlist } from '../lib/wishlist';

const HEART_PATH =
  'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z';

export default function WishlistButton({ productId, className = '' }) {
  const { has, toggle } = useWishlist();
  const active = has(productId);
  const rawId = useId();
  const filterId = `wo-goo-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const heartRef = useRef(null);
  const dropARef = useRef(null);
  const dropBRef = useRef(null);
  const prevActiveRef = useRef(active);

  useEffect(() => {
    const becameActive = active && !prevActiveRef.current;
    prevActiveRef.current = active;
    if (!becameActive) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const heart = heartRef.current;
    const dropA = dropARef.current;
    const dropB = dropBRef.current;
    if (!heart) return undefined;

    gsap.killTweensOf([heart, dropA, dropB]);
    gsap.set(heart, { svgOrigin: '12 12', scale: 0.35 });
    const tl = gsap.timeline();
    tl.to(heart, { scale: 1.18, duration: 0.28, ease: 'back.out(2.6)' }, 0)
      .to(heart, { scale: 1, duration: 0.22, ease: 'power2.out' }, 0.28);
    if (dropA) {
      tl.fromTo(
        dropA,
        { attr: { cy: 22, cx: 8.5, r: 2.4 }, opacity: 1 },
        { attr: { cy: 13, cx: 10, r: 0.4 }, opacity: 0.4, duration: 0.44, ease: 'power2.in' },
        0.03
      );
    }
    if (dropB) {
      tl.fromTo(
        dropB,
        { attr: { cy: 23, cx: 15.5, r: 2.1 }, opacity: 1 },
        { attr: { cy: 14, cx: 14, r: 0.4 }, opacity: 0.4, duration: 0.48, ease: 'power2.in' },
        0.08
      );
    }
    return () => {
      tl.kill();
    };
  }, [active]);

  return (
    <button
      type="button"
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const added = toggle(productId);
        toast.success(added ? 'Saved to wishlist ♥' : 'Removed from wishlist');
      }}
      className={`wo-toggle inline-flex items-center justify-center h-8 w-8 rounded-full bg-white/90 border shadow-sm transition-colors ${
        active ? 'border-red-400/60' : 'border-gold/30 hover:border-gold/60'
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`h-4 w-4 overflow-visible transition-colors ${active ? 'text-red-500' : 'text-slate-400'}`}
        aria-hidden="true"
      >
        <defs>
          <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.1" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>

        <path
          d={HEART_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          className={`transition-opacity duration-200 ${active ? 'opacity-0' : 'opacity-100'}`}
        />

        {active && (
          <g filter={`url(#${filterId})`} fill="#ef4444">
            <path ref={heartRef} d={HEART_PATH} />
            <circle ref={dropARef} cx="12" cy="16" r="0" />
            <circle ref={dropBRef} cx="12" cy="16" r="0" />
          </g>
        )}
      </svg>
    </button>
  );
}
