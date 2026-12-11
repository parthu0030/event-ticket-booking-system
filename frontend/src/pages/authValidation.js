// Mirrors backend/src/validators/auth.validator.js so most mistakes are caught before a request.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return undefined;
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = name.trim();
  if (!trimmedName) errors.name = 'Name is required';
  else if (trimmedName.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (trimmedName.length > 80) errors.name = 'Name must be at most 80 characters';

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!password) errors.password = 'Password is required';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (password.length > 72) errors.password = 'Password must be at most 72 characters';
  // bcrypt only uses the first 72 bytes; "€" alone is 3 bytes in UTF-8.
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Password is too long: accented letters and symbols count as more than one character';
  }

  if (!confirmPassword) errors.confirmPassword = 'Confirm your password';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}
