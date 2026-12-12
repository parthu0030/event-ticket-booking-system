import { Outlet } from 'react-router';
import Footer from '../components/layout/Footer.jsx';
import Navbar from '../components/layout/Navbar.jsx';
import PageTransition from '../components/layout/PageTransition.jsx';

export default function MainLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <PageTransition>{children ?? <Outlet />}</PageTransition>
      </main>
      <Footer />
    </div>
  );
}
