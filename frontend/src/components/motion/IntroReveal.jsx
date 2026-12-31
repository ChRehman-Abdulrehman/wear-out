import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const STORAGE_KEY = 'wo_intro_seen';
const DISPLAY_FONT = '"Bebas Neue", Oswald, "Arial Narrow", sans-serif';

function shouldShowIntro() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(STORAGE_KEY)) return false;
  } catch {
    /* storage blocked */
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    return false;
  }
  return true;
}

function markSeen() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, '1');
  } catch {
    /* ignore */
  }
}

export default function IntroReveal() {
  const [show, setShow] = useState(shouldShowIntro);
  const overlayRef = useRef(null);
  const svgRef = useRef(null);
  const ringRef = useRef(null);
  const outlineRef = useRef(null);
  const fillRef = useRef(null);
  const tlRef = useRef(null);
  const endingRef = useRef(false);

  const skip = useCallback(() => {
    if (endingRef.current) return;
    endingRef.current = true;
    markSeen();
    tlRef.current?.kill();
    tlRef.current = null;
    setShow(false);
  }, []);

  const finish = useCallback(() => {
    if (endingRef.current) return;
    endingRef.current = true;
    markSeen();
    tlRef.current = null;
    const el = overlayRef.current;
    if (!el) {
      setShow(false);
      return;
    }
    gsap.to(el, {
      opacity: 0,
      duration: 0.24,
      ease: 'power1.out',
      onComplete: () => setShow(false),
    });
  }, []);

  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (!show) return undefined;
    endingRef.current = false;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const ring = ringRef.current;
    const ringLen = ring?.getTotalLength?.() || 0;
    if (ring) gsap.set(ring, { strokeDasharray: ringLen, strokeDashoffset: ringLen });
    gsap.set(outlineRef.current, { opacity: 0 });
    gsap.set(fillRef.current, { opacity: 0, y: 12 });
    gsap.set(svgRef.current, { attr: { viewBox: '0 0 1440 900' } });

    const tl = gsap.timeline({
      defaults: { ease: 'power2.out' },
      onComplete: () => finishRef.current?.(),
    });

    tl.to(outlineRef.current, { opacity: 1, duration: 0.32 }, 0.04);
    if (ring) tl.to(ring, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 0.06);
    tl.to(fillRef.current, { opacity: 1, y: 0, duration: 0.5 }, 0.34);
    tl.to({}, { duration: 0.22 });
    tl.to(
      svgRef.current,
      {
        attr: { viewBox: '698 381.25 44 27.5' },
        duration: 0.95,
        ease: 'power3.inOut',
      },
      '>-0.04'
    );
    tl.to(overlayRef.current, { opacity: 0, duration: 0.22, ease: 'power1.out' }, '>-0.14');

    tlRef.current = tl;

    const onKey = (event) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      tl.kill();
      if (tlRef.current === tl) tlRef.current = null;
      document.body.style.overflow = prevOverflow;
    };
  }, [show, skip]);

  if (!show) return null;

  return (
    <div
      ref={overlayRef}
      id="wo-intro-overlay"
      className="fixed inset-0 z-[300] cursor-pointer overflow-hidden bg-transparent"
      onClick={skip}
      role="dialog"
      aria-modal="true"
      aria-label="Wear Out intro animation"
    >
      <svg
        ref={svgRef}
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <mask id="wo-intro-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="900">
            <rect x="0" y="0" width="1440" height="900" fill="#ffffff" />
            <g fill="#000000" stroke="#000000" strokeLinejoin="round">
              <circle cx="720" cy="300" r="76" fill="none" strokeWidth="22" />
              <text x="720" y="326" textAnchor="middle" fontFamily={DISPLAY_FONT} fontSize="84" fontWeight="700" letterSpacing="4">
                WO
              </text>
              <text x="720" y="452" textAnchor="middle" fontFamily={DISPLAY_FONT} fontSize="104" fontWeight="700" letterSpacing="16">
                WEAR OUT
              </text>
              <text
                x="720"
                y="498"
                textAnchor="middle"
                fontFamily="Inter, system-ui, sans-serif"
                fontSize="18"
                fontWeight="600"
                letterSpacing="9"
                strokeWidth="2"
              >
                STREETWEAR · PAKISTAN
              </text>
            </g>
          </mask>
        </defs>

        <rect x="0" y="0" width="1440" height="900" fill="#0a0a0a" mask="url(#wo-intro-mask)" />

        <g ref={outlineRef} aria-hidden="true">
          <circle
            ref={ringRef}
            cx="720"
            cy="300"
            r="76"
            fill="none"
            stroke="#EDEDED"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <g fill="none" stroke="#EDEDED" strokeWidth="2.2" strokeLinejoin="round">
            <text x="720" y="326" textAnchor="middle" fontFamily={DISPLAY_FONT} fontSize="84" fontWeight="700" letterSpacing="4">
              WO
            </text>
            <text x="720" y="452" textAnchor="middle" fontFamily={DISPLAY_FONT} fontSize="104" fontWeight="700" letterSpacing="16">
              WEAR OUT
            </text>
          </g>
          <text
            x="720"
            y="498"
            textAnchor="middle"
            fontFamily="Inter, system-ui, sans-serif"
            fontSize="18"
            fontWeight="600"
            letterSpacing="9"
            fill="none"
            stroke="#EDEDED"
            strokeWidth="1.2"
          >
            STREETWEAR · PAKISTAN
          </text>
        </g>

        <g ref={fillRef} aria-hidden="true">
          <rect x="668" y="536" width="104" height="3" fill="#FF1F1F" />
          <text
            x="720"
            y="580"
            textAnchor="middle"
            fontFamily="Inter, system-ui, sans-serif"
            fontSize="15"
            fontWeight="600"
            letterSpacing="8"
            fill="#F4F1EB"
          >
            WEAR YOUR CONFIDENCE
          </text>
        </g>
      </svg>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
        className="absolute bottom-5 right-5 z-10 rounded-full border border-white/20 px-4 py-1.5 text-[10px] uppercase tracking-[0.24em] text-white/60 transition-colors hover:border-white/50 hover:text-white"
      >
        Skip
      </button>
    </div>
  );
}
