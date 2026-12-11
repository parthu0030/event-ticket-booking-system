import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';
import TextField from '../components/ui/TextField.jsx';
import useAuth from '../hooks/useAuth.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useToast from '../hooks/useToast.js';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { validateRegistration } from './authValidation.js';

// Public sign-up always creates a regular member account. There is no role field:
// the API ignores one if sent, and administrators are created with `npm run db:create-admin`.
export default function RegisterPage() {
  useDocumentTitle('Create an account');
  const { register } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? '/';

  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    const nextErrors = validateRegistration(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const user = await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      showToast({ title: 'Account created', description: `Welcome to Gather, ${user.name.split(' ')[0]}.` });
      navigate(from, { replace: true });
    } catch (requestError) {
      setErrors(getFieldErrors(requestError));
      setFormError(getErrorMessage(requestError));
      setIsSubmitting(false);
    }
  }

  const field = (name) => ({
    value: values[name],
    error: errors[name],
    onChange: (event) => update(name, event.target.value),
  });

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-1.5 text-sm text-muted">Book tickets in a few steps and keep all your bookings in one place.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
        {formError && <Alert>{formError}</Alert>}
        <TextField id="register-name" label="Full name" autoComplete="name" maxLength={80} autoFocus {...field('name')} />
        <TextField id="register-email" label="Email" type="email" autoComplete="email" {...field('email')} />
        <PasswordField
          id="register-password"
          label="Password"
          autoComplete="new-password"
          maxLength={72}
          hint="At least 8 characters."
          {...field('password')}
        />
        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          maxLength={72}
          {...field('confirmPassword')}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="font-medium text-ink underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
