export const passwordHint = 'Use 12 or more characters with uppercase, lowercase, a number, and a symbol.';

export function passwordChecks(value) {
  return [value.length >= 12, /[A-Z]/.test(value), /[a-z]/.test(value), /\d/.test(value), /[^a-zA-Z0-9\s]/.test(value)];
}

export function fieldError(name, values, register) {
  const value = values[name];
  if (name === 'email') {
    if (!value.trim()) return 'Enter your email address.';
    if (value.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      return 'Enter a valid email address.';
    }
  }
  if (name === 'firstName' || name === 'lastName') {
    if (!value.trim()) return `Enter your ${name === 'firstName' ? 'first' : 'last'} name.`;
    if ([...value.trim()].length > 60) return 'Use 60 characters or fewer.';
    if (/\p{Cc}/u.test(value.trim())) return 'Remove control characters.';
  }
  if (name === 'password') {
    if (!value) return 'Enter your password.';
    if (new TextEncoder().encode(value).length > 72) return 'Use a password of at most 72 UTF-8 bytes.';
    if (register && !passwordChecks(value).every(Boolean)) return 'Your password does not meet the requirements.';
  }
  if (name === 'confirmPassword' && (!value || value !== values.password)) {
    return value ? 'Passwords must match.' : 'Confirm your password.';
  }
  return '';
}
