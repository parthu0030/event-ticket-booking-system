import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/authContext.js';
import { ToastContext } from '../context/toastContext.js';
import * as bookingService from '../services/bookingService.js';
import * as eventService from '../services/eventService.js';
import EventDetailsPage from './EventDetailsPage.jsx';

// The booking flow on the event page, with the API services mocked: no request leaves the
// test. Seat counts and booking rules are enforced by the API (backend/tests/bookings.test.js);
// these tests cover what the page sends and shows.
vi.mock('../services/eventService.js', () => ({ getEvent: vi.fn() }));
vi.mock('../services/bookingService.js', () => ({ bookTickets: vi.fn() }));

const DAY = 24 * 60 * 60 * 1000;
const SIGNED_OUT = { status: 'anonymous', isAdmin: false };
const CUSTOMER = { status: 'authenticated', isAdmin: false };

function testEvent(overrides = {}) {
  return {
    id: 'evt-1',
    code: 'TEST-001',
    name: 'Test Concert',
    description: 'A test event.',
    category: 'Music',
    date: new Date(Date.now() + 10 * DAY).toISOString(),
    venue: 'Test Hall',
    address: '1 Test Road',
    city: 'Mumbai',
    organizer: 'Test Organizer',
    imageUrl: null,
    priceInPaise: 50_000,
    totalSeats: 100,
    availableSeats: 40,
    ...overrides,
  };
}

function LoginPage() {
  const { state } = useLocation();
  return (
    <>
      <h1>Log in</h1>
      <p data-testid="state">{JSON.stringify(state ?? null)}</p>
    </>
  );
}

function renderEventPage({ auth = CUSTOMER, state } = {}) {
  const showToast = vi.fn();
  const view = render(
    <AuthContext.Provider value={auth}>
      <ToastContext.Provider value={{ showToast }}>
        <MemoryRouter initialEntries={[{ pathname: '/events/evt-1', state }]}>
          <Routes>
            <Route path="/events/:eventId" element={<EventDetailsPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </ToastContext.Provider>
    </AuthContext.Provider>,
  );
  return { ...view, showToast };
}

// The desktop booking panel. (The mobile bar repeats the same controls.)
async function bookingPanel(container) {
  await screen.findByRole('heading', { level: 1, name: 'Test Concert' });
  return within(container.querySelector('aside'));
}

const shownQuantity = (panel) => within(panel.getByRole('group', { name: 'Number of tickets' })).getByRole('status').textContent;

beforeEach(() => {
  vi.mocked(eventService.getEvent).mockReset().mockResolvedValue(testEvent());
  vi.mocked(bookingService.bookTickets).mockReset();
});

describe('Booking tickets on the event page', () => {
  it('books the chosen quantity for a signed-in user and shows the booking the API returned', async () => {
    vi.mocked(bookingService.bookTickets).mockResolvedValue({
      id: 'booking-123',
      quantity: 2,
      totalPriceInPaise: 100_000,
      status: 'CONFIRMED',
      event: testEvent({ availableSeats: 38 }),
    });
    const { container } = renderEventPage();
    const panel = await bookingPanel(container);

    fireEvent.click(panel.getByRole('button', { name: 'Add one ticket' }));
    expect(shownQuantity(panel)).toBe('2');
    expect(panel.getByText('Total').nextElementSibling.textContent).toBe('₹1,000');

    fireEvent.click(panel.getByRole('button', { name: 'Book tickets' }));

    const dialog = await screen.findByRole('dialog', { name: 'Booking confirmed' });
    expect(bookingService.bookTickets).toHaveBeenCalledExactlyOnceWith('evt-1', 2);
    expect(within(dialog).getByText('booking-123')).toBeTruthy();
    expect(within(dialog).getByText('2 tickets')).toBeTruthy();
    // The event is fetched again, so the page shows the seats that are left now.
    await waitFor(() => expect(eventService.getEvent).toHaveBeenCalledTimes(2));
  });

  it('sends a signed-out visitor to log in with the chosen quantity, without booking', async () => {
    const { container } = renderEventPage({ auth: SIGNED_OUT });
    const panel = await bookingPanel(container);

    fireEvent.click(panel.getByRole('button', { name: 'Add one ticket' }));
    fireEvent.click(panel.getByRole('button', { name: 'Add one ticket' }));
    fireEvent.click(panel.getByRole('button', { name: 'Log in to book' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
    expect(JSON.parse(screen.getByTestId('state').textContent)).toEqual({
      from: '/events/evt-1',
      returnState: { resumeBooking: { quantity: 3 } },
    });
    expect(bookingService.bookTickets).not.toHaveBeenCalled();
  });

  it('after logging in, restores the quantity but waits for the user to book', async () => {
    const { container } = renderEventPage({ state: { resumeBooking: { quantity: 3 } } });
    const panel = await bookingPanel(container);

    expect(shownQuantity(panel)).toBe('3');
    expect(panel.getByText('You’re logged in')).toBeTruthy();
    expect(bookingService.bookTickets).not.toHaveBeenCalled();
  });

  it('shows the API’s reason when a booking is refused, and reloads the event', async () => {
    vi.mocked(bookingService.bookTickets).mockRejectedValue({
      response: { status: 409, data: { success: false, message: 'Only 1 seat is available' } },
    });
    const { container } = renderEventPage();
    const panel = await bookingPanel(container);

    fireEvent.click(panel.getByRole('button', { name: 'Book tickets' }));

    expect(await panel.findByText('Booking failed')).toBeTruthy();
    expect(panel.getByText('Only 1 seat is available')).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Booking confirmed' })).toBeNull();
    await waitFor(() => expect(eventService.getEvent).toHaveBeenCalledTimes(2));
  });

  it('does not offer booking for a sold-out event', async () => {
    vi.mocked(eventService.getEvent).mockResolvedValue(testEvent({ availableSeats: 0 }));
    const { container } = renderEventPage();
    const panel = await bookingPanel(container);

    expect(panel.getByRole('button', { name: 'Sold out' }).disabled).toBe(true);
    expect(panel.queryByRole('button', { name: 'Book tickets' })).toBeNull();
  });

  it('never lets the quantity go below 1 or above the seats left', async () => {
    vi.mocked(eventService.getEvent).mockResolvedValue(testEvent({ availableSeats: 2 }));
    const { container } = renderEventPage();
    const panel = await bookingPanel(container);
    const add = panel.getByRole('button', { name: 'Add one ticket' });

    expect(panel.getByRole('button', { name: 'Remove one ticket' }).disabled).toBe(true);
    fireEvent.click(add);
    expect(shownQuantity(panel)).toBe('2');
    expect(add.disabled).toBe(true);
  });
});
