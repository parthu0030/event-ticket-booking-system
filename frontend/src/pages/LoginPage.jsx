import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';
import TextField from '../components/ui/TextField.jsx';
import useAuth from '../hooks/useAuth.js';
import usePageMeta from '../hooks/usePageMeta.js';
import useToast from '../hooks/useToast.js';
import { readResumeBooking } from '../utils/authRedirect.js';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { validateEmail } from './authValidation.js';

const FIELD_IDS = { email: 'login-email', password: 'login-password' };

const focusField = (field) => document.getElementById(FIELD_IDS[field])?.focus();

// There is no "Remember me" option: every session lasts JWT_EXPIRES_IN (1 day by default)
// and survives browser restarts, so the API has no shorter session for it to choose.
export default function LoginPage() {
  usePageMeta({ title: 'Log in', noindex: true });
  const { login } = useAuth();
  const showToast = useToast();
  const location = useLocation();
  const isFinishingBooking = Boolean(readResumeBooking(location.state?.returnState));

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Blocks a second submit (double click, Enter twice) before the button re-renders as disabled.
  const submittingRef = useRef(false);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    setFormError(null);
    const nextErrors = {};
    const emailError = validateEmail(values.email);
    if (emailError) nextErrors.email = emailError;
    if (!values.password) nextErrors.password = 'Password is required';
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const user = await login({ email: values.email.trim(), password: values.password });
      showToast({ title: `Welcome back, ${user.name.split(' ')[0]}` });
      // GuestRoute now sends the user back to the page that asked them to log in.
    } catch (requestError) {
      submittingRef.current = false;
      setIsSubmitting(false);
      const fieldErrors = getFieldErrors(requestError);
      setErrors(fieldErrors);
      // The API gives one message for an unknown email and a wrong password, so this
      // never reveals whether an account exists.
      setFormError(Object.keys(fieldErrors).length > 0 ? null : getErrorMessage(requestError));
      focusField(Object.keys(fieldErrors)[0] ?? 'password');
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Log in</h1>
      <p className="mt-1.5 text-sm text-muted">Welcome back. Log in to book tickets and manage your bookings.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
        {isFinishingBooking && !formError && (
          <Alert tone="info" title="Log in to finish booking">
            Your ticket selection is kept. You’ll confirm the booking on the event page.
          </Alert>
        )}
        {formError && <Alert>{formError}</Alert>}
        <TextField
          id={FIELD_IDS.email}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          error={errors.email}
          onChange={(event) => update('email', event.target.value)}
          autoFocus
        />
        <PasswordField
          id={FIELD_IDS.password}
          name="password"
          label="Password"
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onChange={(event) => update('password', event.target.value)}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New to Gather?{' '}
        <Link to="/register" state={location.state} className="font-medium text-ink underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
