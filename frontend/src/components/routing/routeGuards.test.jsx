import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../context/authContext.js';
import AdminRoute from './AdminRoute.jsx';
import GuestRoute from './GuestRoute.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

// The "no access" page sits inside the public layout (navbar, footer, city picker). A plain
// stand-in keeps these tests about the guards. The API enforces the same rules on every
// request; these guards only decide what the interface shows.
vi.mock('../../layouts/MainLayout.jsx', () => ({
  default: ({ children }) => <main>{children}</main>,
}));

const LOADING = { status: 'loading', isAdmin: false };
const SIGNED_OUT = { status: 'anonymous', isAdmin: false };
const CUSTOMER = { status: 'authenticated', isAdmin: false };
const ADMIN = { status: 'authenticated', isAdmin: true };

// Every page shows its name, the path it was reached at and the router state it received.
function Page({ name }) {
  const { pathname, state } = useLocation();
  return (
    <>
      <h1>{name}</h1>
      <p data-testid="path">{pathname}</p>
      <p data-testid="state">{JSON.stringify(state ?? null)}</p>
    </>
  );
}

function renderAt(entry, auth) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/" element={<Page name="Home" />} />
          <Route path="/for-you" element={<Page name="For you" />} />
          <Route path="/events/:eventId" element={<Page name="Event details" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-bookings" element={<Page name="My bookings" />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<Page name="Admin dashboard" />} />
          </Route>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Page name="Log in" />} />
            <Route path="/register" element={<Page name="Register" />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const shownPath = () => screen.getByTestId('path').textContent;
const shownState = () => JSON.parse(screen.getByTestId('state').textContent);

describe('ProtectedRoute', () => {
  it('shows a spinner while an earlier session is checked', () => {
    renderAt('/my-bookings', LOADING);

    expect(screen.getByRole('status').textContent).toBe('Checking your session');
    expect(screen.queryByRole('heading', { name: 'My bookings' })).toBeNull();
  });

  it('sends signed-out visitors to log in, remembering the page they asked for', () => {
    renderAt('/my-bookings?view=past', SIGNED_OUT);

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy();
    expect(shownState()).toEqual({ from: '/my-bookings?view=past' });
  });

  it('shows the page to a signed-in user', () => {
    renderAt('/my-bookings', CUSTOMER);

    expect(screen.getByRole('heading', { name: 'My bookings' })).toBeTruthy();
  });
});

describe('AdminRoute', () => {
  it('sends signed-out visitors to log in, remembering the admin page', () => {
    renderAt('/admin', SIGNED_OUT);

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy();
    expect(shownState()).toEqual({ from: '/admin' });
  });

  it('shows a signed-in customer a "no access" page instead of the dashboard', () => {
    renderAt('/admin', CUSTOMER);

    expect(screen.getByRole('heading', { name: 'You don’t have access to this page' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Admin dashboard' })).toBeNull();
  });

  it('shows the dashboard to an admin', async () => {
    renderAt('/admin', ADMIN);

    expect(await screen.findByRole('heading', { name: 'Admin dashboard' })).toBeTruthy();
  });

  it('shows a spinner, not the "no access" page, while the session is checked', () => {
    renderAt('/admin', LOADING);

    expect(screen.getByRole('status').textContent).toBe('Checking your session');
    expect(screen.queryByRole('heading', { name: 'You don’t have access to this page' })).toBeNull();
  });
});

describe('GuestRoute', () => {
  it('shows the login and register forms to signed-out visitors', () => {
    renderAt('/login', SIGNED_OUT);
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy();
  });

  it('after login, returns to the page that asked, with that page’s state', () => {
    const state = { from: '/events/evt-1', returnState: { resumeBooking: { quantity: 3 } } };
    renderAt({ pathname: '/login', state }, CUSTOMER);

    expect(shownPath()).toBe('/events/evt-1');
    expect(shownState()).toEqual({ resumeBooking: { quantity: 3 } });
  });

  it('after login with no page to return to, goes home', () => {
    renderAt('/login', CUSTOMER);

    expect(shownPath()).toBe('/');
  });

  it('after registering, offers Gather Match onboarding', () => {
    renderAt('/register', CUSTOMER);

    expect(shownPath()).toBe('/for-you');
    expect(shownState()).toEqual({ welcome: true });
  });

  it('never follows a return address outside the app', () => {
    renderAt({ pathname: '/login', state: { from: '//evil.example/steal' } }, CUSTOMER);

    expect(shownPath()).toBe('/');
  });
});
