import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { createPortal } from 'react-dom';

const CINEMATIC_DARK = '#0B0B0F';
const CINEMATIC_GOLD = '#C9A66B';

function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-5) break;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= dx / d;
    }
    t = Math.min(1, Math.max(0, t));
    return sampleY(t);
  };
}

const wipeEase = cubicBezier(0.76, 0, 0.24, 1);

function fullPath(w, h) {
  return `M0 0 L${w} 0 L${w} ${h} L0 ${h} Z`;
}

// Fill from the bottom up, top edge bowed upward in the middle.
function coverPath(w, h, p) {
  const arch = h * 0.16;
  const e = h + arch - p * (h + 2.2 * arch);
  const c = e - 2 * arch;
  return `M0 ${e.toFixed(1)} Q${(w / 2).toFixed(1)} ${c.toFixed(1)} ${w} ${e.toFixed(1)} L${w} ${h} L0 ${h} Z`;
}

// Fill from the top down, bottom edge bowed downward in the middle.
function revealPath(w, h, r) {
  const arch = h * 0.16;
  const e = h - r * (h + 2.2 * arch);
  const c = e + 2 * arch;
  return `M0 0 L${w} 0 L${w} ${e.toFixed(1)} Q${(w / 2).toFixed(1)} ${c.toFixed(1)} 0 ${e.toFixed(1)} Z`;
}

const CurvedWipe = forwardRef(function CurvedWipe(_, ref) {
  const rootRef = useRef(null);
  const svgRef = useRef(null);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const st = useRef({ w: 0, h: 0, raf: 0, mode: 'full', p: 1, active: false });

  const measure = useCallback(() => {
    const root = rootRef.current;
    const w = (root && root.clientWidth) || window.innerWidth;
    const h = (root && root.clientHeight) || window.innerHeight;
    st.current.w = w;
    st.current.h = h;
    if (svgRef.current) svgRef.current.setAttribute('viewBox', `0 0 ${w} ${h}`);
    return { w, h };
  }, []);

  const paint = useCallback((mode, p) => {
    const { w, h } = st.current;
    const front = frontRef.current;
    const back = backRef.current;
    if (!front || !back || !w || !h) return;
    if (mode === 'full') {
      const d = fullPath(w, h);
      front.setAttribute('d', d);
      back.setAttribute('d', d);
      return;
    }
    if (mode === 'cover') {
      front.setAttribute('d', coverPath(w, h, p));
      back.setAttribute('d', coverPath(w, h, Math.min(1, p * 1.12)));
      return;
    }
    front.setAttribute('d', revealPath(w, h, p));
    back.setAttribute('d', revealPath(w, h, Math.min(1, p * 0.86)));
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (!st.current.active) return;
      measure();
      paint(st.current.mode, st.current.p);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(st.current.raf);
    };
  }, [measure, paint]);

  const animate = useCallback(
    (mode, ms, reduced) =>
      new Promise((resolve) => {
        const root = rootRef.current;
        if (!root) {
          resolve();
          return;
        }
        cancelAnimationFrame(st.current.raf);
        measure();
        st.current.active = true;
        st.current.mode = mode;
        st.current.p = 0;
        root.dataset.active = 'true';
        root.style.visibility = 'visible';
        root.style.pointerEvents = 'auto';
        root.style.cursor = 'wait';

        if (reduced) {
          if (backRef.current) backRef.current.style.display = 'none';
          paint('full', 1);
          const from = mode === 'cover' ? 0 : 1;
          const to = mode === 'cover' ? 1 : 0;
          const dur = Math.max(120, Math.min(ms, 200));
          root.style.opacity = String(from);
          const start = performance.now();
          const step = (now) => {
            const t = Math.min(1, (now - start) / dur);
            root.style.opacity = String(from + (to - from) * t);
            if (t < 1) {
              st.current.raf = requestAnimationFrame(step);
            } else {
              resolve();
            }
          };
          st.current.raf = requestAnimationFrame(step);
          return;
        }

        root.style.opacity = '1';
        if (backRef.current) backRef.current.style.display = '';
        paint(mode, 0);
        const start = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - start) / ms);
          const e = wipeEase(t);
          st.current.p = e;
          paint(mode, e);
          if (t < 1) {
            st.current.raf = requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        st.current.raf = requestAnimationFrame(step);
      }),
    [measure, paint]
  );

  useImperativeHandle(
    ref,
    () => ({
      cover: (ms, reduced) => animate('cover', ms, reduced),
      reveal: (ms, reduced) => animate('reveal', ms, reduced),
      hide: () => {
        cancelAnimationFrame(st.current.raf);
        const root = rootRef.current;
        st.current.active = false;
        if (!root) return;
        root.dataset.active = 'false';
        root.style.visibility = 'hidden';
        root.style.pointerEvents = 'none';
        root.style.cursor = '';
      },
    }),
    [animate]
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div ref={rootRef} className="wo-curved-wipe" aria-hidden="true" data-active="false">
      <svg ref={svgRef} width="100%" height="100%" preserveAspectRatio="none" focusable="false">
        <path ref={backRef} fill={CINEMATIC_GOLD} d="" />
        <path ref={frontRef} fill={CINEMATIC_DARK} d="" />
      </svg>
    </div>,
    document.body
  );
});

export default CurvedWipe;
