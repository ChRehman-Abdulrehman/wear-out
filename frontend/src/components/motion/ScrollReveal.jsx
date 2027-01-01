import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../../lib/pageTransition';

gsap.registerPlugin(ScrollTrigger);

export default function ScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.querySelector('main');
    if (!root) return undefined;
    if (prefersReducedMotion()) return undefined;

    const seen = new WeakSet();
    const ctx = gsap.context(() => {});

    const setup = (el) => {
      if (seen.has(el)) return;
      seen.add(el);
      ctx.add(() => {
        const kids = el.hasAttribute('data-reveal-children') ? Array.from(el.children) : null;
        const targets = kids && kids.length ? kids : el;
        gsap.fromTo(
          targets,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power3.out',
            stagger: kids ? 0.06 : 0,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });
    };

    const scan = () => {
      root.querySelectorAll('[data-reveal]').forEach(setup);
    };
    scan();

    const mo = new MutationObserver(() => {
      scan();
      ScrollTrigger.refresh();
    });
    mo.observe(root, { childList: true, subtree: true });

    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener('load', onLoad);
      mo.disconnect();
      ctx.revert();
    };
  }, [pathname]);

  return null;
}
