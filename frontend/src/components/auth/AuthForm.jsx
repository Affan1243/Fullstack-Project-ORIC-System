import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiMessage } from '../../api/client';
import { AuthLayout } from './AuthLayout';
import { Button, ErrorNotice, Input, useToast } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import { fieldError, passwordHint } from '../../utils/validation';
import { PasswordStrength } from './PasswordStrength';
import styles from './auth.module.css';

export function AuthForm({ register = false }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [values, setValues] = useState({ email: '', password: '', firstName: '', lastName: '', confirmPassword: '' });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  const field = (name) => ({
    id: name,
    name,
    required: true,
    value: values[name],
    disabled: busy,
    error: touched[name] ? fieldError(name, values, register) : undefined,
    onBlur: () => setTouched((previous) => ({ ...previous, [name]: true })),
    onChange: (event) => {
      setValues((previous) => ({ ...previous, [name]: event.target.value }));
      setFailure('');
    },
  });

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const names = register ? ['firstName', 'lastName', 'email', 'password', 'confirmPassword'] : ['email', 'password'];
    setTouched(Object.fromEntries(names.map((name) => [name, true])));
    const invalid = names.find((name) => fieldError(name, values, register));
    if (invalid) { event.currentTarget.elements[invalid].focus(); return; }

    setBusy(true);
    setFailure('');
    const { email, firstName, lastName, password } = values;
    const credentials = { email: email.trim().toLowerCase(), password };
    try {
      if (register) await auth.register({ ...credentials, firstName: firstName.trim(), lastName: lastName.trim() });
      else await auth.login(credentials);
      toast(register ? 'Your account is ready.' : 'Signed in successfully.');
      const from = location.state?.from;
      navigate(from?.startsWith('/') && !from.startsWith('//') ? from : '/dashboard', { replace: true });
    } catch (error) {
      setFailure(apiMessage(error, 'Could not connect to ResearchHub. Please try again.'));
      setBusy(false);
    }
  }

  const action = register ? 'Create account' : 'Sign in';
  return (
    <AuthLayout>
      <div className={styles.heading}>
        <h1>{register ? 'Create your account' : 'Sign in to ResearchHub'}</h1>
        <p>{register ? 'Set up your researcher account to join the workspace.' : 'Welcome back. Sign in to your research workspace.'}</p>
      </div>
      <form className={styles.form} onSubmit={submit} noValidate aria-busy={busy}>
        {register && (
          <div className={styles.nameRow}>
            <Input {...field('firstName')} label="First name" autoComplete="given-name" />
            <Input {...field('lastName')} label="Last name" autoComplete="family-name" />
          </div>
        )}
        <Input {...field('email')} label="Email address" type="email" autoComplete={register ? 'email' : 'username'} placeholder="you@university.edu" />
        <Input {...field('password')} label="Password" type={showPassword ? 'text' : 'password'}
          autoComplete={register ? 'new-password' : 'current-password'} helper={register ? passwordHint : undefined}
          trailing={
            <Button variant="ghost" size="sm" iconOnly aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword} onClick={() => setShowPassword((previous) => !previous)}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </Button>
          } />
        {register && (
          <>
            <PasswordStrength value={values.password} />
            <Input {...field('confirmPassword')} label="Confirm password" type="password" autoComplete="new-password" />
          </>
        )}
        <Button type="submit" size="lg" loading={busy}>{busy ? (register ? 'Creating account…' : 'Signing in…') : action}</Button>
        <div className={styles.formError}>{failure && <ErrorNotice>{failure}</ErrorNotice>}</div>
      </form>
      <p className={styles.formFooter}>
        {register ? 'Already have an account?' : 'New to ResearchHub?'}{' '}
        <Link to={register ? '/login' : '/register'} state={location.state}>{register ? 'Sign in' : 'Create an account'}</Link>
      </p>
    </AuthLayout>
  );
}
