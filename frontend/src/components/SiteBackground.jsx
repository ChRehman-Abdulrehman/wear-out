import { useEffect, useRef, useState } from 'react';
import { useConfig } from '../context/ConfigContext';
import { prefersReducedMotion } from '../lib/pageTransition';

function isSlowConnection() {
  if (typeof navigator === 'undefined') return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return /(^|-)2g$/.test(conn.effectiveType || '');
}

function looksLikeVideo(url) {
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url || '');
}

function VideoBackground({ url, poster }) {
  const videoRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [slow] = useState(isSlowConnection);
  const [reduced] = useState(prefersReducedMotion);

  useEffect(() => {
    if (reduced || failed) return undefined;
    const video = videoRef.current;
    if (!video) return undefined;
    let raf = 0;
    let metaReady = false;
    let target = 0;
    let destroyed = false;

    const computeTarget = () => {
      const max = (document.documentElement.scrollHeight || 0) - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      target = p * dur;
    };
    const onMeta = () => {
      metaReady = true;
      computeTarget();
      try {
        video.pause();
      } catch {
        /* ignore */
      }
    };
    const onScroll = () => computeTarget();
    const tick = () => {
      if (destroyed) return;
      if (metaReady && video.readyState >= 1) {
        const current = video.currentTime || 0;
        const diff = target - current;
        if (Math.abs(diff) > 0.012) {
          try {
            video.currentTime = current + diff * 0.16;
          } catch {
            /* ignore */
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };

    video.addEventListener('loadedmetadata', onMeta);
    if (video.readyState >= 1) onMeta();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    raf = requestAnimationFrame(tick);
    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      video.removeEventListener('loadedmetadata', onMeta);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [failed, reduced, url]);

  if (failed) {
    return poster ? (
      <img
        src={poster}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
        loading="eager"
        decoding="async"
        fetchPriority="low"
      />
    ) : (
      <div className="absolute inset-0 wo-site-bg-fallback" aria-hidden="true" />
    );
  }

  return (
    <>
      {poster ? (
        <img
          src={poster}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
          decoding="async"
          fetchPriority="low"
        />
      ) : (
        <div className="absolute inset-0 wo-site-bg-fallback" aria-hidden="true" />
      )}
      <video
        ref={videoRef}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
        src={url}
        poster={poster || undefined}
        muted
        playsInline
        preload={slow || reduced ? 'metadata' : 'auto'}
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        onLoadedData={() => setReady(true)}
        onError={() => setFailed(true)}
      />
    </>
  );
}

export default function SiteBackground() {
  const config = useConfig();
  const bg = config?.siteBackground || {};
  const url = typeof bg.url === 'string' ? bg.url.trim() : '';
  const poster = typeof bg.poster === 'string' ? bg.poster.trim() : '';
  const isVideo = Boolean(url) && (bg.type === 'video' || looksLikeVideo(url));

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('wo-has-site-bg', Boolean(url));
    return () => root.classList.remove('wo-has-site-bg');
  }, [url]);

  if (!url) return null;

  return (
    <div className="wo-site-bg fixed inset-0 -z-10 overflow-hidden bg-[#0e0e0e] pointer-events-none select-none" aria-hidden="true">
      {isVideo ? (
        <VideoBackground url={url} poster={poster} />
      ) : (
        <img
          src={url}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
          decoding="async"
          fetchPriority="low"
        />
      )}
      <div className="wo-site-bg-scrim absolute inset-0" />
    </div>
  );
}
