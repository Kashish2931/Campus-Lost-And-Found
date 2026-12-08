import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SearchIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { isAuthenticated, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(() =>
    searchParams.get('signup') === 'success'
      ? { type: 'success', message: 'Account created! Please login.' }
      : null
  );

  useEffect(() => {
    document.title = 'Login — Campus Lost & Found';
  }, []);

  useEffect(() => {
    if (searchParams.get('signup') === 'success') {
      setAlert({ type: 'success', message: 'Account created! Please login.' });
    }
  }, [searchParams]);

  if (!loading && isAuthenticated) {
    const destination = location.state?.from?.pathname
      ? `${location.state.from.pathname}${location.state.from.search || ''}`
      : '/dashboard.html';
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedEmail === '' || password === '') {
      setAlert({ type: 'error', message: 'Please enter your email and password.' });
      return;
    }

    setSubmitting(true);
    setAlert(null);

    try {
      await login({ email: trimmedEmail, password });
      const destination = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : '/dashboard.html';
      navigate(destination, { replace: true });
    } catch (error) {
      setAlert({
        type: 'error',
        message: error.message || 'Wrong email or password. Please try again.'
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar variant="auth-login" />

      <main className="auth-layout">
        <section className="auth-card-wrap" aria-labelledby="loginHeading">
          <div className="auth-card">
            <div className="brand">
              <div className="brand-icon" aria-hidden="true">
                <SearchIcon />
              </div>

              <h1 id="loginHeading">Welcome back</h1>
              <p>Login to continue to your dashboard</p>
            </div>

            {alert && (
              <div
                id="loginAlert"
                className={`alert alert-${alert.type}`}
                role="alert"
                aria-live="polite"
                aria-atomic="true"
              >
                {alert.message}
              </div>
            )}

            <form id="loginForm" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="email">Email</label>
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
                  placeholder="Your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  aria-required="true"
                />
              </div>

              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? 'Logging in...' : 'Login'}
              </button>
            </form>

            <p className="auth-footer">
              New here? <Link to="/signup.html">Create an account</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

