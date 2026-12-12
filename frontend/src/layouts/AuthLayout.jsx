import { Outlet, useLocation } from 'react-router';
import Container from '../components/layout/Container.jsx';

// The card rises in once; moving between Log in and Sign up swaps only its contents, which
// fade and rise in place.
export default function AuthLayout() {
  const { pathname } = useLocation();
  return (
    <Container className="flex justify-center py-10 sm:py-16">
      <div className="w-full max-w-md animate-fade-up rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
        <div key={pathname} className="animate-rise [--rise:10px]">
          <Outlet />
        </div>
      </div>
    </Container>
  );
}
