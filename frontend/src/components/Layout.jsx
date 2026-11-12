import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import AnnouncementBar from './AnnouncementBar';
import SideAnnouncement from './SideAnnouncement';
import TicketFooter from './TicketFooter';
import CartDrawer from './CartDrawer';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-mist">
      <Navbar />
      <AnnouncementBar />
      <SideAnnouncement />
      <main className="flex-1">
        <Outlet />
      </main>
      <TicketFooter />
      <CartDrawer />
    </div>
  );
}
