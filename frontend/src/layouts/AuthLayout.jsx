import { Outlet } from 'react-router';
import Container from '../components/layout/Container.jsx';

export default function AuthLayout() {
  return (
    <Container className="flex justify-center py-10 sm:py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 sm:p-8">
        <Outlet />
      </div>
    </Container>
  );
}
