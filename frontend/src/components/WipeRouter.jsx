import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Router, createPath, parsePath } from 'react-router-dom';
import CurvedWipe from './motion/CurvedWipe';
import { prefersReducedMotion } from '../lib/pageTransition';
import { ADMIN_LOGIN_PATH, SELLER_LOGIN_PATH, SELLER_SIGNUP_PATH } from '../authPaths';

const COVER_MS = 450;
const REVEAL_MS = 450;
const UTILITY_PREFIXES = ['/admin', '/seller'];

function isUtilityPath(pathname) {
  if (!pathname) return false;
  if (pathname === ADMIN_LOGIN_PATH || pathname === SELLER_LOGIN_PATH || pathname === SELLER_SIGNUP_PATH) return true;
  return UTILITY_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function createKey() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function rawTo(to) {
  if (typeof to === 'string') return to;
  if (to && typeof to === 'object') {
    const path = `${to.pathname || ''}${to.search || ''}${to.hash || ''}`;
    return path || '/';
  }
  return '/';
}

function resolveTo(to) {
  const raw = rawTo(to);
  try {
    const url = new URL(raw, window.location.href);
    return {
      sameOrigin: url.origin === window.location.origin,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
      href: `${url.pathname}${url.search}${url.hash}`,
    };
  } catch {
    return { sameOrigin: true, pathname: raw, search: '', hash: '', href: raw };
  }
}

const delay = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

// Hold the covered screen until the new page has painted, fonts are ready and
// any route skeleton has cleared. Always capped so a slow API can never trap
// the wipe on screen.
function waitForPageReady() {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(hard);
      resolve();
    };
    const hard = window.setTimeout(finish, 1800);
    requestAnimationFrame(() => {
      requestAnimationFrame(async () => {
        try {
          const fonts = document.fonts && document.fonts.ready;
          if (fonts) await Promise.race([fonts, delay(350)]);
          const start = performance.now();
          while (performance.now() - start < 1100) {
            const busy = document.querySelector('.wo-skeleton, [data-route-loading="true"]');
            if (!busy) break;
            await delay(50);
          }
          await delay(40);
        } finally {
          finish();
        }
      });
    });
  });
}

export default function WipeRouter({ children }) {
  const initialRef = useRef(null);
  if (!initialRef.current) {
    const st = typeof window !== 'undefined' ? window.history.state : null;
    const key = (st && st.key) || createKey();
    const idx = st && typeof st.idx === 'number' ? st.idx : 0;
    const usr = st && typeof st === 'object' && 'usr' in st ? st.usr : null;
    try {
      window.history.replaceState({ ...(st && typeof st === 'object' ? st : {}), key, idx }, '');
    } catch {
      /* ignore */
    }
    initialRef.current = {
      location: {
        pathname: window.location.pathname,
        search: window.location.search,
        hash: window.location.hash,
        state: usr,
        key,
      },
      idx,
    };
  }

  const [navState, setNavState] = useState(() => ({ location: initialRef.current.location, action: 'POP' }));
  const navRef = useRef(navState);
  navRef.current = navState;
  const idxRef = useRef(initialRef.current.idx);
  const phaseRef = useRef('idle');
  const queueRef = useRef(null);
  const wipeRef = useRef(null);
  const startTaskRef = useRef(null);

  const startTask = useCallback((task) => {
    if (phaseRef.current !== 'idle') {
      queueRef.current = task;
      return;
    }
    const wipe = wipeRef.current;
    const reduced = prefersReducedMotion();
    phaseRef.current = 'cover';
    if (!wipe) {
      try {
        task.apply();
      } catch (err) {
        console.error(err);
      }
      phaseRef.current = 'idle';
      return;
    }
    wipe
      .cover(COVER_MS, reduced)
      .then(async () => {
        phaseRef.current = 'covered';
        try {
          task.apply();
        } catch (err) {
          console.error(err);
        }
        await waitForPageReady();
        phaseRef.current = 'reveal';
        await wipe.reveal(REVEAL_MS, reduced);
        wipe.hide();
        phaseRef.current = 'idle';
        const next = queueRef.current;
        queueRef.current = null;
        if (next) startTaskRef.current(next);
      })
      .catch(() => {
        if (wipe) wipe.hide();
        phaseRef.current = 'idle';
      });
  }, []);

  useEffect(() => {
    startTaskRef.current = startTask;
  }, [startTask]);

  const navigator = useMemo(() => {
    const applyNow = (next, action, href, replace) => {
      const idx = replace ? idxRef.current : idxRef.current + 1;
      if (href) {
        try {
          window.history[replace ? 'replaceState' : 'pushState']({ usr: next.state, key: next.key, idx }, '', href);
        } catch {
          window.location[replace ? 'replace' : 'assign'](href);
          return;
        }
      }
      idxRef.current = idx;
      setNavState({ location: next, action });
    };

    const goTo = (to, state, replace) => {
      const resolved = resolveTo(to);
      if (!resolved.sameOrigin) {
        if (replace) window.location.replace(rawTo(to));
        else window.location.assign(rawTo(to));
        return;
      }
      const current = navRef.current.location;
      const next = {
        pathname: resolved.pathname || '/',
        search: resolved.search || '',
        hash: resolved.hash || '',
        state: state ?? null,
        key: createKey(),
      };
      const samePath = next.pathname === current.pathname && next.search === current.search;
      if (samePath && next.hash === current.hash) return;
      const commit = () => applyNow(next, replace ? 'REPLACE' : 'PUSH', resolved.href, replace);
      if (samePath || isUtilityPath(next.pathname) || isUtilityPath(current.pathname)) {
        commit();
        return;
      }
      // Under an active cover (incl. a redirect fired while the new page mounts)
      // just commit; the wipe is already up and the page-ready wait will cover it.
      if (phaseRef.current === 'cover' || phaseRef.current === 'covered') {
        commit();
        return;
      }
      startTask({ apply: commit });
    };

    return {
      createHref: (to) => {
        const raw = typeof to === 'string' ? to : createPath(to);
        try {
          const url = new URL(raw, window.location.href);
          if (url.origin !== window.location.origin) return raw;
          return `${url.pathname}${url.search}${url.hash}`;
        } catch {
          return raw;
        }
      },
      encodeLocation: (to) => {
        const parsed = typeof to === 'string' ? parsePath(to) : to || {};
        return { pathname: parsed.pathname || '', search: parsed.search || '', hash: parsed.hash || '' };
      },
      go: (delta) => window.history.go(delta),
      push: (to, state) => goTo(to, state, false),
      replace: (to, state) => goTo(to, state, true),
    };
  }, [startTask]);

  // Browser back / forward: the URL moves immediately, but the React location is
  // only committed once the curved cover is fully on screen.
  useEffect(() => {
    const onPop = (event) => {
      const st = event.state;
      const key = (st && st.key) || createKey();
      const idx = st && typeof st.idx === 'number' ? st.idx : 0;
      const next = {
        pathname: window.location.pathname,
        search: window.location.search,
        hash: window.location.hash,
        state: st && typeof st === 'object' && 'usr' in st ? st.usr : null,
        key,
      };
      const current = navRef.current.location;
      const apply = () => {
        idxRef.current = idx;
        setNavState({ location: next, action: 'POP' });
      };
      if (isUtilityPath(next.pathname) || isUtilityPath(current.pathname)) {
        apply();
        return;
      }
      if (next.pathname === current.pathname && next.search === current.search) {
        apply();
        return;
      }
      startTaskRef.current({ apply });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Raw <a href="/..."> links that are not React Router Links still get the wipe.
  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target ? target.closest('a[href]') : null;
      if (!anchor) return;
      if (anchor.closest('[data-no-wipe]')) return;
      const linkTarget = anchor.getAttribute('target');
      if (linkTarget && linkTarget !== '_self') return;
      if (anchor.hasAttribute('download')) return;
      const rel = (anchor.getAttribute('rel') || '').toLowerCase();
      if (rel.includes('external')) return;
      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || /^(mailto|tel|javascript|sms):/i.test(rawHref)) return;
      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const current = navRef.current.location;
      if (url.pathname === current.pathname && url.search === current.search && url.hash === current.hash) return;
      if (url.pathname === current.pathname && url.search === current.search && url.hash) return;
      event.preventDefault();
      navigator.push(`${url.pathname}${url.search}${url.hash}`);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigator]);

  return (
    <>
      <Router location={navState.location} navigationType={navState.action} navigator={navigator}>
        {children}
      </Router>
      <CurvedWipe ref={wipeRef} />
    </>
  );
}
