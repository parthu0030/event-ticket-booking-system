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
import { validateRegistration } from './authValidation.js';

const FIELD_IDS = {
  name: 'register-name',
  email: 'register-email',
  password: 'register-password',
  confirmPassword: 'register-confirm-password',
};

const focusField = (field) => document.getElementById(FIELD_IDS[field])?.focus();

// Public sign-up always creates a customer account (the USER role). There is no role field:
// the API strips one if sent, and administrators are created with `npm run db:create-admin`.
export default function RegisterPage() {
  usePageMeta({ title: 'Create an account', noindex: true });
  const { register } = useAuth();
  const showToast = useToast();
  const location = useLocation();
  const isFinishingBooking = Boolean(readResumeBooking(location.state?.returnState));

  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    setFormError(null);
    const nextErrors = validateRegistration(values);
    setErrors(nextErrors);
    const firstInvalid = Object.keys(FIELD_IDS).find((field) => nextErrors[field]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const user = await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      showToast({ title: 'Account created', description: `Welcome to Gather, ${user.name.split(' ')[0]}.` });
      // GuestRoute now sends the new user on, signed in.
    } catch (requestError) {
      submittingRef.current = false;
      setIsSubmitting(false);
      const fieldErrors = getFieldErrors(requestError);
      if (requestError.response?.status === 409) {
        // An account already uses this email: show it on the field it is about.
        fieldErrors.email = getErrorMessage(requestError);
      }
      setErrors(fieldErrors);
      const firstServerError = Object.keys(FIELD_IDS).find((field) => fieldErrors[field]);
      setFormError(firstServerError ? null : getErrorMessage(requestError));
      if (firstServerError) focusField(firstServerError);
    }
  }

  const field = (name) => ({
    id: FIELD_IDS[name],
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => update(name, event.target.value),
  });

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-1.5 text-sm text-muted">Book tickets in a few steps and keep all your bookings in one place.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
        {isFinishingBooking && !formError && (
          <Alert tone="info" title="Create an account to finish booking">
            Your ticket selection is kept. You’ll confirm the booking on the event page.
          </Alert>
        )}
        {formError && <Alert>{formError}</Alert>}
        <TextField label="Full name" autoComplete="name" maxLength={80} autoFocus {...field('name')} />
        <TextField label="Email" type="email" autoComplete="email" inputMode="email" {...field('email')} />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          maxLength={72}
          hint="At least 8 characters."
          {...field('password')}
        />
        <PasswordField label="Confirm password" autoComplete="new-password" maxLength={72} {...field('confirmPassword')} />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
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
