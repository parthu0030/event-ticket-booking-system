import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { DURATION, prefersReducedMotion } from '../../utils/motion.js';

const EASE_OUT_QUART = 'cubic-bezier(0.25, 1, 0.5, 1)';

// Fades each newly opened page in, so moving between pages never flashes. Opacity only: a
// transform here would become the containing block of the page's fixed elements (the mobile
// booking bar) and pin them to the page instead of the screen. The first page of a visit is
// not faded; its sections have their own entrances. Changing only the query string (Explore's
// filters) does not fade either.
export default function PageTransition({ children }) {
  const { pathname } = useLocation();
  const ref = useRef(null);
  const shownPathname = useRef(pathname);

  useLayoutEffect(() => {
    if (shownPathname.current === pathname) return undefined;
    shownPathname.current = pathname;
    const element = ref.current;
    if (typeof element?.animate !== 'function') return undefined;
    const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: prefersReducedMotion() ? DURATION.fast : DURATION.page,
      easing: EASE_OUT_QUART,
    });
    return () => animation.cancel();
  }, [pathname]);

  return <div ref={ref}>{children}</div>;
}
