import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SearchIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { isValidEmail } from '../services/authService';

export default function Signup() {
  const { isAuthenticated, loading, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    document.title = 'Sign Up — Campus Lost & Found';
  }, []);

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard.html" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName === '') {
      setAlert({ type: 'error', message: 'Please enter your name.' });
      return;
    }
    if (trimmedName.length < 2) {
      setAlert({ type: 'error', message: 'Name must be at least 2 characters long.' });
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setAlert({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      setAlert({ type: 'error', message: 'Password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setAlert({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    setAlert(null);

    try {
      await register({
        name: trimmedName,
        email: normalizedEmail,
        password
      });
      navigate('/index.html?signup=success', { replace: true });
    } catch (error) {
      setAlert({
        type: 'error',
        message: error.message || 'Registration failed. Please try again.'
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar variant="auth-signup" />

      <main className="auth-layout">
        <section className="auth-card-wrap" aria-labelledby="signupHeading">
          <div className="auth-card">
            <div className="brand">
              <div className="brand-icon" aria-hidden="true">
                <SearchIcon />
              </div>

              <h1 id="signupHeading">Create your account</h1>
              <p>Sign up to start reporting lost &amp; found items</p>
            </div>

            {alert && (
              <div
                id="signupAlert"
                className={`alert alert-${alert.type}`}
                role="alert"
                aria-live="polite"
                aria-atomic="true"
              >
                {alert.message}
              </div>
            )}

            <form id="signupForm" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  placeholder="e.g. Rahul Sharma"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  aria-required="true"
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">College Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="e.g. rahul@college.edu"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  aria-required="true"
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  aria-required="true"
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="Type the password again"
                  autoComplete="new-password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  aria-required="true"
                />
              </div>

              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <p className="auth-footer">
              Already have an account? <Link to="/">Login</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

