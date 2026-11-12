import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';

export default function SideAnnouncement() {
  const { pathname } = useLocation();
  const [image, setImage] = useState('');
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    api
      .getPublicSettings()
      .then((s) => setImage(String(s?.sideAnnouncement?.image || '').trim()))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setClosed(false);
  }, [pathname]);

  if (!image || closed) return null;

  return (
    <aside className="fixed right-3 top-24 md:top-28 z-40 w-28 sm:w-36 md:w-44">
      <div className="relative aspect-[4/5] rounded-lg overflow-hidden border-2 border-[#2B2B2B] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
        <button
          type="button"
          onClick={() => setClosed(true)}
          aria-label="Close announcement"
          className="absolute -top-0 -right-0 z-10 h-6 w-6 flex items-center justify-center rounded-bl-md bg-[#FF1F1F] text-white text-sm font-bold leading-none hover:bg-[#2B2B2B] transition-colors"
        >
          ×
        </button>
        <img
          src={image}
          alt="Announcement"
          className="absolute inset-0 block h-full w-full object-cover"
          onError={() => setClosed(true)}
        />
      </div>
    </aside>
  );
}
