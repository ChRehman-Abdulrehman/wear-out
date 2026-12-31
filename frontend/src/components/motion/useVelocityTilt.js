import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Pointer velocity + position driven tilt. Also lifts/scales the element on
 * hover, giving cards a tactile "growing" feel. Mouse-only, reduced-motion safe.
 */
export default function useVelocityTilt({
  max = 5.5,
  lift = -4,
  scale = 1.012,
  perspective = 900,
  positionWeight = 0.45,
  velocityWeight = 1.9,
} = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return undefined;

    gsap.set(el, { transformPerspective: perspective, transformStyle: 'preserve-3d' });
    const opts = { duration: 0.5, ease: 'power3.out' };
    const rx = gsap.quickTo(el, 'rotationX', opts);
    const ry = gsap.quickTo(el, 'rotationY', opts);
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power2.out' });
    const scaleTo = gsap.quickTo(el, 'scale', { duration: 0.35, ease: 'power2.out' });

    let lastX = null;
    let lastY = null;
    let lastT = 0;

    const clamp = (v) => Math.max(-max, Math.min(max, v));

    const enter = () => {
      yTo(lift);
      scaleTo(scale);
      el.classList.add('wo-is-tilting');
    };

    const move = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const now = performance.now();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      const dt = Math.max(now - lastT, 8);
      const vx = lastX === null ? 0 : (e.clientX - lastX) / dt;
      const vy = lastY === null ? 0 : (e.clientY - lastY) / dt;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;

      const tiltY = clamp(nx * max * positionWeight + vx * velocityWeight);
      const tiltX = clamp(-ny * max * positionWeight + vy * velocityWeight * 0.75);
      rx(tiltX);
      ry(tiltY);
    };

    const leave = () => {
      lastX = null;
      lastY = null;
      lastT = 0;
      rx(0);
      ry(0);
      yTo(0);
      scaleTo(1);
      el.classList.remove('wo-is-tilting');
    };

    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform,transformPerspective,transformStyle' });
      el.classList.remove('wo-is-tilting');
    };
  }, [max, lift, scale, perspective, positionWeight, velocityWeight]);

  return ref;
}
