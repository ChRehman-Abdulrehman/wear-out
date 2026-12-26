import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Navbar from './Navbar';
import AnnouncementBar from './AnnouncementBar';
import SideAnnouncement from './SideAnnouncement';
import TicketFooter from './TicketFooter';
import CartDrawer from './CartDrawer';

export default function Layout() {
  const location = useLocation();
  const outlet = useOutlet();
  const reduceMotion = useReducedMotion();

  return (
    <div className="min-h-screen flex flex-col bg-mist">
      <Navbar />
      <AnnouncementBar />
      <SideAnnouncement />
      <main className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      <TicketFooter />
      <CartDrawer />
    </div>
  );
}
