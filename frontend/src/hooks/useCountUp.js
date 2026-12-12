import { useEffect, useState } from 'react';
import { DURATION, countUpValue, prefersReducedMotion } from '../utils/motion.js';

const canAnimate = () => typeof requestAnimationFrame === 'function' && !prefersReducedMotion();

// Counts from 0 up to `target` once, easing out, then holds the exact value. Visitors who
// prefer reduced motion (and environments without animation frames) get the value at once.
// When `target` changes the count restarts from 0.
export default function useCountUp(target, duration = DURATION.count) {
  const [state, setState] = useState(() => ({ target, value: canAnimate() ? 0 : target }));
  // A new target restarts the count (state adjusted during render, as React recommends).
  if (state.target !== target) setState({ target, value: canAnimate() ? 0 : target });

  useEffect(() => {
    if (!canAnimate()) return undefined;
    let frame = 0;
    let started = null;
    const step = (now) => {
      started ??= now;
      const progress = (now - started) / duration;
      setState({ target, value: countUpValue(target, progress) });
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return state.target === target ? state.value : target;
}
