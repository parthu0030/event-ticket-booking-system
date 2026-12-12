import { useCallback } from 'react';
import { prefersReducedMotion, revealDelays } from '../utils/motion.js';

// One IntersectionObserver for the whole site. Elements that come into view in the same
// callback (a row of cards, a freshly loaded page of results) are staggered in reading order.
let observer = null;

function reveal(element, delay = 0) {
  if (delay) element.style.setProperty('--reveal-delay', `${delay}ms`);
  element.setAttribute('data-revealed', '');
}

function sharedObserver() {
  observer ??= new IntersectionObserver((entries) => {
    const arriving = entries.filter((entry) => entry.isIntersecting);
    const delays = revealDelays(arriving.map((entry) => entry.boundingClientRect));
    arriving.forEach((entry, index) => {
      observer.unobserve(entry.target);
      reveal(entry.target, delays[index]);
    });
  });
  return observer;
}

// A ref callback for an element marked data-reveal (see index.css): the element stays hidden
// until it first comes into view, then rises in once. Without IntersectionObserver, or for
// visitors who prefer reduced motion, it is shown straight away.
export default function useReveal() {
  return useCallback((element) => {
    if (!element || element.hasAttribute('data-revealed')) return undefined;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      reveal(element);
      return undefined;
    }
    const shared = sharedObserver();
    shared.observe(element);
    return () => shared.unobserve(element);
  }, []);
}
