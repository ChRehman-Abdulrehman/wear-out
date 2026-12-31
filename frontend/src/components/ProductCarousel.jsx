import { useEffect, useRef, useState } from 'react';
import { imgUrl } from '../lib/img';

const FALLBACK = '/wo.svg';

function clampRatio(value) {
  if (!Number.isFinite(value) || value <= 0) return 3 / 4;
  return Math.max(0.55, Math.min(1.85, value));
}

export default function ProductCarousel({ images = [], alt = '', className = '' }) {
  const safeImages = images.length > 0 ? images : [FALLBACK];
  const count = safeImages.length;
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ratios, setRatios] = useState({});
  const touchX = useRef(null);
  const key = safeImages.join('|');

  useEffect(() => {
    setCurrent(0);
  }, [key]);

  useEffect(() => {
    if (count <= 1 || paused) return undefined;
    const id = setInterval(() => setCurrent((c) => (c + 1) % count), 4000);
    return () => clearInterval(id);
  }, [count, paused]);

  const go = (dir) => setCurrent((c) => (c + dir + count) % count);

  const activeSrc = safeImages[current] || FALLBACK;
  const aspectRatio = clampRatio(ratios[activeSrc]);

  const captureRatio = (src, el) => {
    if (!el) return;
    if (el.currentSrc?.endsWith(FALLBACK) || el.src?.endsWith(FALLBACK)) return;
    const w = el.naturalWidth;
    const h = el.naturalHeight;
    if (!w || !h) return;
    const ratio = clampRatio(w / h);
    setRatios((prev) => (prev[src] === ratio ? prev : { ...prev, [src]: ratio }));
  };

  return (
    <div className="w-full" data-gallery-main>
      <div
        className={`group relative overflow-hidden bg-[#F4F2EE] transition-[aspect-ratio] duration-300 ease-out ${className}`}
        style={{ aspectRatio }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
          setPaused(true);
        }}
        onTouchEnd={(e) => {
          const start = touchX.current;
          touchX.current = null;
          setPaused(false);
          if (start === null) return;
          const dx = e.changedTouches[0].clientX - start;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        {safeImages.map((src, i) => {
          const isNear =
            count <= 3 ||
            i === current ||
            i === (current + 1) % count ||
            i === (current - 1 + count) % count;
          if (!isNear) return null;
          const isActive = i === current;
          return (
            <img
              key={`${src}-${i}`}
              src={imgUrl(src, 1200)}
              alt={isActive ? alt : ''}
              aria-hidden={!isActive}
              data-gallery-active={isActive ? 'true' : 'false'}
              className={`absolute inset-0 w-full h-full object-contain object-center p-2 sm:p-3 transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.015] ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchpriority={i === 0 ? 'high' : 'auto'}
              onLoad={(e) => captureRatio(src, e.currentTarget)}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith(FALLBACK)) e.currentTarget.src = FALLBACK;
              }}
            />
          );
        })}

        {count > 1 && (
          <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            {current + 1}/{count}
          </span>
        )}
      </div>

      {count > 1 && (
        <div
          className="flex gap-2 overflow-x-auto bg-white p-2"
          style={{ scrollbarWidth: 'thin' }}
          aria-label="Product images"
        >
          {safeImages.map((src, i) => (
            <button
              key={`${src}-thumb-${i}`}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`View image ${i + 1}`}
              className={`relative h-16 w-12 shrink-0 overflow-hidden rounded border-2 bg-[#F4F2EE] transition-all ${
                i === current ? 'border-[#FF1F1F] opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={imgUrl(src, 200)}
                alt=""
                className="h-full w-full object-contain p-0.5"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith(FALLBACK)) e.currentTarget.src = FALLBACK;
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
