// Shared controlled form for the Login and Signup pages.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values, mode) {
  const e = {};
  if (mode === 'signup' && !values.name.trim()) e.name = 'Name is required';
  if (!EMAIL_RE.test(values.email)) e.email = 'Enter a valid email';
  if (!values.password) e.password = 'Password is required';
  else if (mode === 'signup' && values.password.length < 8) e.password = 'At least 8 characters';
  else if (mode === 'signup' && !/\d/.test(values.password)) e.password = 'Include at least one number';
  return e;
}

export default function AuthForm({ mode }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values, mode);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setServerError('');
    try {
      if (isSignup) await signup(values.name.trim(), values.email.trim(), values.password);
      else await login(values.email.trim(), values.password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  const fillDemo = () => setValues({ name: '', email: 'demo@jobtracker.dev', password: 'Demo@1234' });

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{isSignup ? 'Start tracking every application.' : 'Log in to see your applications.'}</p>

        <ErrorMessage error={serverError} />

        {isSignup && (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" value={values.name} onChange={handleChange} autoComplete="name"
              aria-invalid={!!errors.name} />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={values.email} onChange={handleChange}
            autoComplete="email" aria-invalid={!!errors.email} />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" value={values.password} onChange={handleChange}
            autoComplete={isSignup ? 'new-password' : 'current-password'} aria-invalid={!!errors.password} />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Please wait...' : isSignup ? 'Sign up' : 'Log in'}
        </button>

        {!isSignup && (
          <button type="button" className="btn btn-ghost btn-block" onClick={fillDemo}>
            Use demo login
          </button>
        )}

        <p className="auth-switch">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </form>
    </div>
  );
}
