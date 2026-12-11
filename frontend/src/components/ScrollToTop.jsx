import { useEffect } from 'react';
import { useLocation } from 'react-router';

// Declarative routing does not reset scroll position, so do it on every page change.
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
