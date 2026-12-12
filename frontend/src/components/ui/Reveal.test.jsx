import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StatCard from '../admin/StatCard.jsx';
import Reveal from './Reveal.jsx';

// Scroll reveals hide content until it comes into view, so the fallbacks matter: content
// must never stay hidden when the browser cannot observe it.

afterEach(() => {
  delete globalThis.IntersectionObserver;
  vi.restoreAllMocks();
});

describe('Reveal', () => {
  it('shows the content at once without IntersectionObserver', () => {
    render(<Reveal>Upcoming events</Reveal>);
    expect(screen.getByText('Upcoming events').hasAttribute('data-revealed')).toBe(true);
  });

  it('waits until the content comes into view, then staggers what arrives together', () => {
    let notify;
    const observed = [];
    globalThis.IntersectionObserver = class {
      constructor(callback) {
        notify = callback;
      }
      observe(element) {
        observed.push(element);
      }
      unobserve() {}
    };

    render(
      <>
        <Reveal>First</Reveal>
        <Reveal>Second</Reveal>
      </>,
    );
    const [first, second] = [screen.getByText('First'), screen.getByText('Second')];
    expect(first.hasAttribute('data-revealed')).toBe(false);

    act(() =>
      notify([
        { target: second, isIntersecting: true, boundingClientRect: { top: 0, left: 300 } },
        { target: first, isIntersecting: true, boundingClientRect: { top: 0, left: 0 } },
      ]),
    );
    expect(first.hasAttribute('data-revealed')).toBe(true);
    expect(second.hasAttribute('data-revealed')).toBe(true);
    expect(second.style.getPropertyValue('--reveal-delay')).not.toBe('');
    expect(observed).toEqual([first, second]);
  });

  it('shows the content at once for visitors who prefer reduced motion', () => {
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
    };
    window.matchMedia = vi.fn(() => ({ matches: true }));
    render(<Reveal>Upcoming events</Reveal>);
    expect(screen.getByText('Upcoming events').hasAttribute('data-revealed')).toBe(true);
    delete window.matchMedia;
  });
});

describe('StatCard', () => {
  // The visible number counts up; assistive technology reads only the final figure.
  it('announces the exact figure while the number counts up', () => {
    render(<StatCard label="Seats available" count={6879} />);
    expect(screen.getByText('6,879', { selector: '.sr-only' })).toBeTruthy();
  });

  it('shows text values unchanged', () => {
    render(<StatCard label="Confirmed bookings" value="Not available" unavailable />);
    expect(screen.getByText('Not available')).toBeTruthy();
  });
});
