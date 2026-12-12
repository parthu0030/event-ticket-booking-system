import { lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import ScrollManager from './components/layout/ScrollManager.jsx';
import AdminRoute from './components/routing/AdminRoute.jsx';
import GuestRoute from './components/routing/GuestRoute.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import MainLayout from './layouts/MainLayout.jsx';
import EventDetailsPage from './pages/EventDetailsPage.jsx';
import ExploreEventsPage from './pages/ExploreEventsPage.jsx';
import ForYouPage from './pages/ForYouPage.jsx';
import HomePage from './pages/HomePage.jsx';
import InfoPage from './pages/InfoPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

// The admin area is loaded on demand, so visitors never download its forms and tables.
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const ManageEventsPage = lazy(() => import('./pages/admin/ManageEventsPage.jsx'));
const CreateEventPage = lazy(() => import('./pages/admin/CreateEventPage.jsx'));
const EditEventPage = lazy(() => import('./pages/admin/EditEventPage.jsx'));

// Bookings used to live at /bookings; keep old links (and their filters) working.
function BookingsRedirect() {
  const { search } = useLocation();
  return <Navigate to={{ pathname: '/my-bookings', search }} replace />;
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<MainLayout />}>
          {/* Public */}
          <Route index element={<HomePage />} />
          <Route path="events" element={<ExploreEventsPage />} />
          <Route path="events/:eventId" element={<EventDetailsPage />} />
          {/* Gather Match. Signed-out visitors see how it works and are invited to log in. */}
          <Route path="for-you" element={<ForYouPage />} />
          <Route path="about" element={<InfoPage page="about" />} />
          <Route path="contact" element={<InfoPage page="contact" />} />
          <Route path="terms" element={<InfoPage page="terms" />} />
          <Route path="privacy" element={<InfoPage page="privacy" />} />
          <Route path="bookings" element={<BookingsRedirect />} />

          {/* Signed-out visitors only */}
          <Route element={<GuestRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>
          </Route>

          {/* Signed-in users */}
          <Route element={<ProtectedRoute />}>
            <Route path="my-bookings" element={<MyBookingsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>


          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Admins only, in their own layout. The API enforces the same rule on every admin endpoint. */}
        <Route path="admin" element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="events" element={<ManageEventsPage />} />
            <Route path="events/new" element={<CreateEventPage />} />
            <Route path="events/:eventId/edit" element={<EditEventPage />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
