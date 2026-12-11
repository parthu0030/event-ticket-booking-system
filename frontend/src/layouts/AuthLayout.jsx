import { Outlet } from 'react-router';
import Container from '../components/Container.jsx';

export default function AuthLayout() {
  return (
    <Container className="flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </Container>
  );
}
