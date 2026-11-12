import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';

const DISMISS_KEY = 'wearout_announcement_dismissed';

export default function AnnouncementBar() {
  const { pathname } = useLocation();
  const [announcement, setAnnouncement] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    api
      .getPublicSettings()
      .then((s) => setAnnouncement(s?.announcement || null))
      .catch(() => {});
  }, []);

  const text = String(announcement?.text || '').trim();
  const page = String(announcement?.page || '').trim();

  useEffect(() => {
    if (!text) return;
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === text);
    } catch {
      setDismissed(false);
    }
  }, [text]);

  if (!text || dismissed) return null;
  if (pathname.startsWith('/admin') || pathname.startsWith('/seller')) return null;

  const showOnHome = pathname === '/';
  const showOnPage = page && page !== '/' && pathname === page;
  if (!showOnHome && !showOnPage) return null;

  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, text);
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };

  const duration = Math.max(14, Math.min(40, text.length * 0.35));

  return (
    <div className="relative bg-[#1F1F1F] border-b border-[#FF1F1F]/40 overflow-hidden">
      <div className="max-w-7xl mx-auto pl-4 pr-12 py-2 overflow-hidden">
        <div
          className="announce-track flex w-max items-center whitespace-nowrap will-change-transform"
          style={{ animationDuration: `${duration}s` }}
        >
          {[0, 1].map((i) => (
            <span key={i} className="flex items-center shrink-0" aria-hidden={i === 1}>
              <span className="mr-4 inline-block h-1.5 w-1.5 rounded-full bg-[#FF1F1F]" />
              <span className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-[#E8E8E8]">
                {text}
              </span>
              <span className="ml-8 inline-block h-1.5 w-1.5 rounded-full bg-[#FF1F1F]" />
            </span>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#1F1F1F] to-transparent" />
      <button
        type="button"
        onClick={close}
        aria-label="Close announcement"
        className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#E8E8E8]/80 transition-colors hover:bg-white/10 hover:text-white"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
          <path d="M6.3 5.3a1 1 0 0 1 1.4 0L10 7.6l2.3-2.3a1 1 0 1 1 1.4 1.4L11.4 9l2.3 2.3a1 1 0 0 1-1.4 1.4L10 10.4l-2.3 2.3a1 1 0 0 1-1.4-1.4L8.6 9 6.3 6.7a1 1 0 0 1 0-1.4Z" />
        </svg>
      </button>
    </div>
  );
}
