import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/authService';
import { extractErrorMessage } from '../utils/formatters';
import { PHOTOS } from '../utils/eventMedia';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import Alert from '../components/Alert';
import GoogleAuthButton from '../components/GoogleAuthButton';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fail = (field, message) => {
    setInvalidField(field);
    setError(message);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInvalidField('');
    setSuccessMsg('');

    if (!name.trim()) {
      fail('name', 'Name is required');
      return;
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      fail('email', 'Please enter a valid email address');
      return;
    }
    if (password.length < 8) {
      fail('password', 'Password must be at least 8 characters long');
      return;
    }

    setSubmitting(true);
    try {
      await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setSuccessMsg('Account created successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1000);
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const passwordLongEnough = password.length >= 8;

  return (
    <AuthLayout
      photo={PHOTOS.concertPhones}
      eyebrow="Join EventPass"
      headline="Concerts, comedy, sports and more — all in one place."
    >
      <h1 className="text-3xl font-extrabold tracking-tight text-snow">Create Account</h1>
      <p className="mt-2 text-sm text-muted">Join EventPass to discover and book upcoming events.</p>

      <Alert type="error" message={error} className="mt-6" />
      <Alert type="success" message={successMsg} className="mt-6" />

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <FormField
          id="name"
          label="Full Name"
          icon="user"
          autoComplete="name"
          value={name}
          invalid={invalidField === 'name'}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Doe"
        />
        <FormField
          id="email"
          label="Email Address"
          icon="mail"
          type="email"
          autoComplete="email"
          value={email}
          invalid={invalidField === 'email'}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jane@example.com"
        />
        <FormField
          id="password"
          label="Password"
          icon="lock"
          type="password"
          autoComplete="new-password"
          value={password}
          invalid={invalidField === 'password'}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          hint={
            password
              ? passwordLongEnough
                ? '✓ Meets the 8 character minimum'
                : `${8 - password.length} more character${8 - password.length === 1 ? '' : 's'} needed`
              : 'Use at least 8 characters.'
          }
        />

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <div className="mt-5">
        <GoogleAuthButton
          disabled={submitting}
          onSuccess={(user) => navigate(user.role === 'admin' ? '/admin' : '/', { replace: true })}
          onError={(msg) => setError(msg)}
        />
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-lavender hover:text-snow hover:underline">
          Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
