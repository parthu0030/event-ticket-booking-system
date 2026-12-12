import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library unmounts after each test by itself only when test globals are enabled,
// which they are not here.
afterEach(() => {
  cleanup();
});

// jsdom has the <dialog> element but not showModal() or close(). This stand-in only opens
// and closes it and fires `close`, which is all ui/Dialog relies on. Focus trapping and the
// backdrop are browser behaviour these tests do not cover.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

// jsdom does no layout, so it has no ResizeObserver. The mobile booking bar uses one only to
// reserve space for itself at the bottom of the page; a stand-in that never reports is enough.
globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
