import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Dialog from './Dialog.jsx';

// The closing animation. jsdom has no Web Animations API, so these tests supply a stand-in
// whose animations finish only when the test says so.

function installAnimations() {
  const animations = [];
  HTMLElement.prototype.animate = vi.fn(function animate() {
    const animation = { onfinish: null, cancel: vi.fn() };
    animation.finish = () => animation.onfinish?.();
    animations.push(animation);
    return animation;
  });
  return animations;
}

function Example({ booking }) {
  return (
    <Dialog open={Boolean(booking)} onClose={() => {}} title="Cancel this booking?">
      {booking && <p>Cancelling {booking.name}</p>}
    </Dialog>
  );
}

afterEach(() => {
  delete HTMLElement.prototype.animate;
});

describe('Dialog', () => {
  it('closes at once when the browser cannot animate', () => {
    const { rerender, container } = render(<Example booking={{ name: 'Neon Tides' }} />);
    expect(screen.getByText('Cancelling Neon Tides')).toBeTruthy();

    rerender(<Example booking={null} />);
    expect(screen.queryByText('Cancelling Neon Tides')).toBeNull();
    expect(container.querySelector('dialog').open).toBe(false);
  });

  // The owner clears its data as it closes; the last content stays while the dialog fades out.
  it('keeps the last content on screen until the closing animation ends', () => {
    const animations = installAnimations();
    const { rerender, container } = render(<Example booking={{ name: 'Neon Tides' }} />);
    const dialog = container.querySelector('dialog');

    rerender(<Example booking={null} />);
    expect(dialog.open).toBe(true);
    expect(screen.getByText('Cancelling Neon Tides')).toBeTruthy();
    expect(animations.length).toBeGreaterThan(0);

    act(() => animations.forEach((animation) => animation.finish()));
    expect(dialog.open).toBe(false);
    expect(screen.queryByText('Cancelling Neon Tides')).toBeNull();
  });

  it('stays open, with the new content, when reopened while closing', () => {
    const animations = installAnimations();
    const { rerender, container } = render(<Example booking={{ name: 'Neon Tides' }} />);
    const dialog = container.querySelector('dialog');

    rerender(<Example booking={null} />);
    rerender(<Example booking={{ name: 'Jazz Night' }} />);
    expect(animations.every((animation) => animation.cancel.mock.calls.length > 0)).toBe(true);

    act(() => animations.forEach((animation) => animation.finish()));
    expect(dialog.open).toBe(true);
    expect(screen.getByText('Cancelling Jazz Night')).toBeTruthy();
  });

  it('marks its variant for the opening animation', () => {
    const { container } = render(
      <Dialog open onClose={() => {}} title="Filters" variant="sheet">
        Filters
      </Dialog>,
    );
    expect(container.querySelector('dialog').dataset.variant).toBe('sheet');
  });
});
