import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { scrollActionFor } from '../../utils/motion.js';

// Scroll position across navigations (declarative routing has no scroll handling of its own):
// - a new page starts at the top, instantly, while the page fades in (see PageTransition);
// - Back and Forward return to where the visitor was, once that page has loaded again: nothing
//   on it is marked aria-busy (its skeletons are gone) and it is tall enough. Restoring over
//   skeletons would land on the wrong content, and the browser's scroll anchoring would then
//   move the page further as the real content replaced them. After a few seconds (a slow
//   API) it stops waiting and the visitor stays at the top;
// - a link with a hash (/#upcoming-events) scrolls smoothly to that section;
// - changing only the query string (Explore's filters) leaves the page where it is.
// Positions are kept per history entry for the tab's session, so a reload restores too. The
// first page of a visit is always the router's entry "default", so a saved position is only
// used for it after a reload or Back/Forward into the site, never when the address was opened
// afresh (typed, bookmarked or linked from elsewhere).

const STORAGE_KEY = 'gather:scroll-positions';
const MAX_ENTRIES = 50;
// How long Back waits for the page (or a hash target) to be ready before giving up.
const WAIT_MS = 4000;

// Content still loading (a busy button is only a request in progress).
const isLoading = () => document.querySelector('[aria-busy="true"]:not(button)') !== null;

function readPositions() {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? []);
  } catch {
    return new Map();
  }
}

function persistPositions(positions) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...positions].slice(-MAX_ENTRIES)));
  } catch {
    // Storage can be full or disabled; restoring within this page load still works.
  }
}

// How this document was loaded: 'navigate' (opened afresh), 'reload' or 'back_forward'.
function pageLoadType() {
  return performance.getEntriesByType?.('navigation')[0]?.type;
}

// The saved positions, minus the first entry's when the address was opened afresh.
function loadPositions(firstKey) {
  const positions = readPositions();
  if (pageLoadType() === 'navigate') positions.delete(firstKey);
  return positions;
}

// Route changes jump: html's smooth scrolling (index.css) is for in-page links only.
// 'instant' overrides the CSS; plain scrollTo(0, top) would follow it and glide.
function jumpTo(top) {
  try {
    window.scrollTo({ top, left: 0, behavior: 'instant' });
  } catch {
    // A browser without 'instant' rejects the option: switch the CSS off for this call.
    const root = document.documentElement;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, top);
    root.style.removeProperty('scroll-behavior');
  }
}

// Calls `attempt` on each animation frame until it returns true, the time runs out or the
// visitor starts scrolling themselves. Returns a function that stops it.
function retryUntil(attempt, onTimeout) {
  let frame = 0;
  const started = Date.now();
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('keydown', stop);
  };
  const run = () => {
    if (attempt()) return stop();
    if (Date.now() - started > WAIT_MS) {
      onTimeout?.();
      return stop();
    }
    frame = requestAnimationFrame(run);
    return undefined;
  };
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('keydown', stop);
  run();
  return stop;
}

export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef(undefined);
  const previousHash = useRef(undefined);
  const positions = useRef(null);

  // The browser's own restoration runs before the page's data has loaded, so it lands short.
  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return undefined;
    const original = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const persist = () => persistPositions(positions.current ?? new Map());
    window.addEventListener('pagehide', persist);
    return () => {
      window.history.scrollRestoration = original;
      window.removeEventListener('pagehide', persist);
    };
  }, []);

  // Remember this entry's position as the visitor scrolls (at most once a frame). A layout
  // effect, so the listener is gone before the next page renders and its scroll events
  // (a shorter page clamps the position) cannot overwrite this entry.
  useLayoutEffect(() => {
    const { key } = location;
    positions.current ??= loadPositions(key);
    let frame = 0;
    const save = () => {
      frame = 0;
      positions.current.set(key, window.scrollY);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(save);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [location]);

  useLayoutEffect(() => {
    const action = scrollActionFor({
      navigationType,
      pathname: location.pathname,
      previousPathname: previousPathname.current,
      hash: location.hash,
      previousHash: previousHash.current,
      savedTop: positions.current.get(location.key),
    });
    const pathChanged = previousPathname.current !== location.pathname;
    previousPathname.current = location.pathname;
    previousHash.current = location.hash;

    if (action.type === 'top') {
      jumpTo(0);
      return undefined;
    }
    if (action.type === 'restore') {
      return retryUntil(() => {
        const reachable = document.documentElement.scrollHeight - window.innerHeight;
        if (isLoading() || reachable < action.top) return false;
        jumpTo(action.top);
        return true;
      });
    }
    if (action.type === 'hash') {
      if (pathChanged) jumpTo(0);
      return retryUntil(() => {
        const target = document.getElementById(action.id);
        target?.scrollIntoView({ block: 'start' });
        return Boolean(target);
      });
    }
    return undefined;
  }, [location, navigationType]);

  return null;
}
