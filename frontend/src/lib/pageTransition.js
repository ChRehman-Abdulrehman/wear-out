export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shakeElement(el) {
  if (!el || typeof el.classList === 'undefined') return;
  el.classList.remove('wo-shake');
  // Force reflow so the animation restarts on rapid repeated errors.
  void el.offsetWidth;
  el.classList.add('wo-shake');
  window.setTimeout(() => el.classList.remove('wo-shake'), 500);
}
