import gsap from 'gsap';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function flyToCartFromElement(sourceEl, opts = {}) {
  if (typeof window === 'undefined') return;
  const bump = () => window.dispatchEvent(new CustomEvent('wearout-cart-bump'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = document.querySelector('[data-cart-target]');

  if (!sourceEl || !target || reduced) {
    bump();
    return;
  }

  const img = sourceEl.tagName === 'IMG' ? sourceEl : sourceEl.querySelector?.('img');
  const rect = (img || sourceEl).getBoundingClientRect();
  const src = opts.imageSrc || img?.currentSrc || img?.src || sourceEl.currentSrc || sourceEl.src;
  const targetRect = target.getBoundingClientRect();

  if (!src || rect.width < 4 || rect.height < 4 || targetRect.width < 2) {
    bump();
    return;
  }

  const clone = document.createElement('div');
  clone.className = 'wo-fly-clone';
  clone.setAttribute('aria-hidden', 'true');
  clone.style.left = `${rect.left}px`;
  clone.style.top = `${rect.top}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;

  const cloneImg = document.createElement('img');
  cloneImg.alt = '';
  cloneImg.src = src;
  cloneImg.draggable = false;
  cloneImg.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;padding:4px;';
  clone.appendChild(cloneImg);
  document.body.appendChild(clone);

  const startX = rect.left + rect.width / 2;
  const startY = rect.top + rect.height / 2;
  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;
  const dx = endX - startX;
  const dy = endY - startY;
  const dist = Math.hypot(dx, dy);

  // Parabolic control point, lifted above the straight line for an arc.
  const arc = clamp(dist * 0.34, 70, 240);
  const cx = dx * 0.5;
  const cy = dy * 0.5 - arc;
  const spin = opts.spin ?? (dx >= 0 ? -12 : 12);
  const endScale = opts.endScale ?? clamp(targetRect.width / Math.max(rect.width, 1) * 0.62, 0.12, 0.26);

  const state = { t: 0 };
  const duration = clamp(0.6 + dist / 2200, 0.62, 1.05);

  const tween = gsap.to(state, {
    t: 1,
    duration,
    ease: 'power1.inOut',
    onUpdate() {
      const t = state.t;
      const u = 1 - t;
      const x = 2 * u * t * cx + t * t * dx;
      const y = 2 * u * t * cy + t * t * dy;
      const scale = 1 + 0.06 * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5) - (1 - endScale) * t;
      const rot = Math.sin(t * Math.PI) * spin;
      clone.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rot}deg)`;
      clone.style.opacity = t > 0.88 ? String(Math.max(0, 1 - (t - 0.88) / 0.12)) : '1';
    },
    onComplete() {
      clone.remove();
      bump();
    },
  });

  return () => {
    tween.kill();
    clone.remove();
  };
}
