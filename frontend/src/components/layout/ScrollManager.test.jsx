import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScrollManager from './ScrollManager.jsx';

// The window's scroll position across navigations. jsdom does no layout and does not scroll,
// so the test owns window.scrollY and the page height, and records window.scrollTo calls.
// Route changes must jump ('instant'), overriding the page's CSS smooth scrolling.
const jumpedTo = (top) => ({ top, left: 0, behavior: 'instant' });

let scrollY = 0;
let pageHeight = 5000;

function scrollPageTo(top) {
  scrollY = top;
  fireEvent.scroll(window);
}

// Runs the animation frames the component has asked for.
async function nextFrames() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

function Page({ name }) {
  const navigate = useNavigate();
  return (
    <>
      <h1>{name}</h1>
      <Link to="/events">Explore</Link>
      <Link to="/events?category=Music">Music</Link>
      <Link to="/events/abc">Event</Link>
      <Link to="/#upcoming">Upcoming</Link>
      <button type="button" onClick={() => navigate(-1)}>
        Back
      </button>
      <section id="upcoming">Upcoming events</section>
    </>
  );
}

function renderApp(entry = '/') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Page name="Home" />} />
        <Route path="/events" element={<Page name="Explore" />} />
        <Route path="/events/:eventId" element={<Page name="Event details" />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  scrollY = 0;
  pageHeight = 5000;
  sessionStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation((x, y) => {
    scrollY = typeof x === 'object' ? x.top : y;
  });
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => pageHeight);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  delete Element.prototype.scrollIntoView;
});

describe('ScrollManager', () => {
  it('leaves the position alone on the first page load', () => {
    renderApp();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('starts a newly opened page at the top', async () => {
    renderApp();
    scrollPageTo(1800);
    fireEvent.click(screen.getByRole('link', { name: 'Explore' }));
    await screen.findByRole('heading', { name: 'Explore' });
    expect(window.scrollTo).toHaveBeenLastCalledWith(jumpedTo(0));
  });

  // Explore keeps its filters in the query string.
  it('keeps the position when only the query string changes', async () => {
    renderApp('/events');
    scrollPageTo(900);
    fireEvent.click(screen.getByRole('link', { name: 'Music' }));
    await nextFrames();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('returns to the previous position on Back', async () => {
    renderApp();
    scrollPageTo(1800);
    await nextFrames();
    fireEvent.click(screen.getByRole('link', { name: 'Event' }));
    await screen.findByRole('heading', { name: 'Event details' });
    expect(scrollY).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await screen.findByRole('heading', { name: 'Home' });
    await nextFrames();
    expect(window.scrollTo).toHaveBeenLastCalledWith(jumpedTo(1800));
  });

  // The previous page's data may still be loading: wait until it is tall enough.
  it('waits for the page to grow before restoring', async () => {
    renderApp();
    scrollPageTo(3000);
    await nextFrames();
    fireEvent.click(screen.getByRole('link', { name: 'Event' }));
    await screen.findByRole('heading', { name: 'Event details' });

    pageHeight = 900;
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await screen.findByRole('heading', { name: 'Home' });
    await nextFrames();
    expect(window.scrollTo).not.toHaveBeenLastCalledWith(jumpedTo(3000));

    pageHeight = 5000;
    await nextFrames();
    expect(window.scrollTo).toHaveBeenLastCalledWith(jumpedTo(3000));
  });

  // Skeletons can be as tall as the real page; restoring over them lands on the wrong content
  // once the data arrives (and the browser's scroll anchoring then moves the page further).
  it('waits until the page has finished loading before restoring', async () => {
    renderApp();
    scrollPageTo(2000);
    await nextFrames();
    fireEvent.click(screen.getByRole('link', { name: 'Event' }));
    await screen.findByRole('heading', { name: 'Event details' });

    const loading = document.createElement('div');
    loading.setAttribute('aria-busy', 'true');
    document.body.append(loading);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await screen.findByRole('heading', { name: 'Home' });
    await nextFrames();
    expect(window.scrollTo).not.toHaveBeenLastCalledWith(jumpedTo(2000));

    loading.remove();
    await nextFrames();
    expect(window.scrollTo).toHaveBeenLastCalledWith(jumpedTo(2000));
  });

  // Every page load of the site starts under the router's key "default", so a position saved
  // earlier in the tab's session may belong to a different visit.
  describe('first page of a visit', () => {
    const loadedBy = (type) => vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type }]);
    const savedForFirstEntry = (top) => sessionStorage.setItem('gather:scroll-positions', JSON.stringify([['default', top]]));

    it('starts at the top when the address was opened afresh', async () => {
      loadedBy('navigate');
      savedForFirstEntry(2400);
      renderApp();
      await nextFrames();
      expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it('returns to the saved position after a reload', async () => {
      loadedBy('reload');
      savedForFirstEntry(2400);
      renderApp();
      await nextFrames();
      expect(window.scrollTo).toHaveBeenLastCalledWith(jumpedTo(2400));
    });
  });

  it('scrolls to the section a link names', async () => {
    renderApp('/events');
    fireEvent.click(screen.getByRole('link', { name: 'Upcoming' }));
    await screen.findByRole('heading', { name: 'Home' });
    await nextFrames();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(Element.prototype.scrollIntoView.mock.contexts[0].id).toBe('upcoming');
  });
});
