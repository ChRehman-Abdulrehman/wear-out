import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import Navbar from './Navbar';
import AnnouncementBar from './AnnouncementBar';
import SideAnnouncement from './SideAnnouncement';
import TicketFooter from './TicketFooter';
import CartDrawer from './CartDrawer';
import IntroReveal from './motion/IntroReveal';
import BurnOverlay from './motion/BurnOverlay';
import { prefersReducedMotion } from '../lib/pageTransition';

function isUtilityRoute(pathname) {
  return /^\/(admin|seller)(\/|$)/.test(pathname || '');
}

function isBurnEnabled() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (prefersReducedMotion()) return false;
  return window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches;
}

export default function Layout() {
  const location = useLocation();
  const outlet = useOutlet();
  const [transition, setTransition] = useState(null);
  const activeRef = useRef(false);
  const transitionIdRef = useRef(0);
  const prevPathRef = useRef(location.pathname);
  const isHomeRoute = location.pathname === '/' || /^\/home\/?$/.test(location.pathname);

  const handleBurnDone = useCallback(() => {
    activeRef.current = false;
    setTransition(null);
  }, []);

  // Every route change renders the new page under a procedural paper burn
  // that plays immediately, with no screenshot work blocking the click.
  useLayoutEffect(() => {
    const prev = prevPathRef.current;
    const path = location.pathname;
    if (prev === path) return;
    prevPathRef.current = path;
    if (activeRef.current) return;
    if (!isBurnEnabled() || isUtilityRoute(path)) return;

    activeRef.current = true;
    const id = ++transitionIdRef.current;
    setTransition({ id, snapshot: null });
  }, [location.pathname]);

  // Soft shake + first invalid field on native form validation failures.
  useEffect(() => {
    const onInvalid = (event) => {
      const el = event.target;
      if (!(el instanceof HTMLElement) || el.closest('[data-no-shake]')) return;
      el.classList.remove('wo-shake');
      void el.offsetWidth;
      el.classList.add('wo-shake');
      window.setTimeout(() => el.classList.remove('wo-shake'), 500);
    };
    document.addEventListener('invalid', onInvalid, true);
    return () => document.removeEventListener('invalid', onInvalid, true);
  }, []);

  return (
    <div className={`min-h-screen flex flex-col ${isHomeRoute ? 'bg-[#050505]' : 'bg-mist'}`}>
      <IntroReveal />
      <Navbar />
      <AnnouncementBar />
      <SideAnnouncement />
      <main className="flex-1">{outlet}</main>
      <TicketFooter />
      <CartDrawer />
      {transition && (
        <BurnOverlay
          key={transition.id}
          snapshot={transition.snapshot}
          onDone={handleBurnDone}
        />
      )}
    </div>
  );
}
