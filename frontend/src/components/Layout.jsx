import { useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import Navbar from './Navbar';
import AnnouncementBar from './AnnouncementBar';
import SideAnnouncement from './SideAnnouncement';
import TicketFooter from './TicketFooter';
import CartDrawer from './CartDrawer';
import SiteBackground from './SiteBackground';
import IntroReveal from './motion/IntroReveal';
import ScrollReveal from './motion/ScrollReveal';
import { useConfig } from '../context/ConfigContext';

export default function Layout() {
  const location = useLocation();
  const outlet = useOutlet();
  const config = useConfig();
  const hasBackground = Boolean(config?.siteBackground?.url);
  const isHomeRoute = location.pathname === '/' || /^\/home\/?$/.test(location.pathname);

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
    <>
      <SiteBackground />
      <ScrollReveal />
      <div
        className={`min-h-screen flex flex-col ${
          hasBackground ? 'bg-transparent' : isHomeRoute ? 'bg-[#050505]' : 'bg-mist'
        }`}
      >
        <IntroReveal />
        <Navbar />
        <AnnouncementBar />
        <SideAnnouncement />
        <main className="flex-1">{outlet}</main>
        <TicketFooter />
        <CartDrawer />
      </div>
    </>
  );
}
