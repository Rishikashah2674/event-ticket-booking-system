import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { loginUser } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../utils/formatters';
import { PHOTOS } from '../utils/eventMedia';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import Alert from '../components/Alert';
import GoogleAuthButton from '../components/GoogleAuthButton';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [invalidFields, setInvalidFields] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const missing = { email: !email.trim(), password: !password };
    setInvalidFields(missing);
    if (missing.email || missing.password) {
      setError('Email and password are required');
      return;
    }

    setSubmitting(true);
    try {
      const response = await loginUser({ email: email.trim(), password });
      const { user, token } = response.data;
      login(user, token);
      navigate(user.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      photo={PHOTOS.concertColour}
      eyebrow="Welcome to EventPass"
      headline="Your front-row seat to the best live experiences."
    >
      <h1 className="text-3xl font-extrabold tracking-tight text-snow">Welcome Back</h1>
      <p className="mt-2 text-sm text-muted">Sign in to book tickets and manage your reservations.</p>

      <Alert type="error" message={error} className="mt-6" />

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <FormField
          id="email"
          label="Email Address"
          icon="mail"
          type="email"
          autoComplete="email"
          value={email}
          invalid={invalidFields.email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <FormField
          id="password"
          label="Password"
          icon="lock"
          type="password"
          autoComplete="current-password"
          value={password}
          invalid={invalidFields.password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-5">
        <GoogleAuthButton
          disabled={submitting}
          onSuccess={(user) => navigate(user.role === 'admin' ? '/admin' : from, { replace: true })}
          onError={(msg) => setError(msg)}
        />
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-lavender hover:text-snow hover:underline">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
