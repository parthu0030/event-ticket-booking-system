import { Route, Routes } from 'react-router';
import ScrollToTop from './components/ScrollToTop.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import MainLayout from './layouts/MainLayout.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import CreateEventPage from './pages/admin/CreateEventPage.jsx';
import EditEventPage from './pages/admin/EditEventPage.jsx';
import ManageEventsPage from './pages/admin/ManageEventsPage.jsx';
import EventDetailsPage from './pages/EventDetailsPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          {/* Public */}
          <Route index element={<HomePage />} />
          <Route path="events/:eventId" element={<EventDetailsPage />} />
          <Route element={<AuthLayout />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>

          {/* Signed-in users — route guards are added with authentication */}
          <Route path="bookings" element={<MyBookingsPage />} />
          <Route path="profile" element={<ProfilePage />} />

          {/* Admins — route guards are added with authentication */}
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="events" element={<ManageEventsPage />} />
            <Route path="events/new" element={<CreateEventPage />} />
            <Route path="events/:eventId/edit" element={<EditEventPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}
