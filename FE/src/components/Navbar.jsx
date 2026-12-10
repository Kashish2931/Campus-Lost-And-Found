import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ClipboardIcon,
  GridIcon,
  LogoutIcon,
  MenuIcon,
  SearchIcon,
  ShieldIcon,
  TargetIcon,
  UserIcon
} from './Icons';

export default function Navbar({ variant = 'app' }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/index.html');
  };

  if (variant === 'auth-login') {
    return (
      <nav className="navbar" aria-label="Main campus navigation">
        <div className="navbar-inner">
          <Link className="nav-brand" to="/" aria-label="Campus Lost and Found home">
            <span className="brand-icon small" aria-hidden="true">
              <SearchIcon />
            </span>
            <span className="brand-name">
              Campus <span className="brand-accent">Lost &amp; Found</span>
            </span>
          </Link>

          <Link className="btn btn-small btn-outline" to="/signup.html">
            Create an account
          </Link>
        </div>
      </nav>
    );
  }

  if (variant === 'auth-signup') {
    return (
      <nav className="navbar" aria-label="Main navigation">
        <div className="navbar-inner">
          <Link className="nav-brand" to="/" aria-label="Campus Lost and Found home">
            <span className="brand-icon small" aria-hidden="true">
              <SearchIcon />
            </span>
            <span className="brand-name">
              Campus <span className="brand-accent">Lost &amp; Found</span>
            </span>
          </Link>

          <Link className="btn btn-small btn-outline" to="/">
            Login
          </Link>
        </div>
      </nav>
    );
  }

  if (variant === 'admin') {
    return (
      <nav className="navbar" aria-label="Admin navigation">
        <div className="navbar-inner">
          <Link className="nav-brand" to="/admin.html">
            <span className="brand-icon small" aria-hidden="true">
              <ShieldIcon />
            </span>
            <span className="brand-name">
              Campus <span className="brand-accent">Admin</span>
            </span>
          </Link>

          <div className="topbar-right">
            <Link className="btn btn-small btn-outline" to="/dashboard.html">
              Dashboard
            </Link>

            <span className="admin-chip">
              <ShieldIcon />
              Admin
            </span>

            <span className="user-chip">
              <UserIcon />
              <span>{user?.name || '—'}</span>
            </span>

            <button type="button" className="btn btn-small btn-outline" onClick={handleLogout}>
              <LogoutIcon />
              Logout
            </button>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="navbar-inner">
        <Link className="nav-brand" to="/dashboard.html">
          <span className="brand-icon small" aria-hidden="true">
            <SearchIcon />
          </span>
          <span className="brand-name">
            Campus <span className="brand-accent">Lost &amp; Found</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="navMenu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <MenuIcon />
        </button>

        <div className={`nav-menu${menuOpen ? ' open' : ''}`} id="navMenu">
          <ul className="nav-links">
            <li>
              <NavLink
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                to="/dashboard.html"
                onClick={() => setMenuOpen(false)}
              >
                <GridIcon />
                Dashboard
              </NavLink>
            </li>

            <li>
              <NavLink
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                to="/browse.html"
                onClick={() => setMenuOpen(false)}
              >
                <SearchIcon />
                Browse
              </NavLink>
            </li>

            <li>
              <NavLink
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                to="/matches.html"
                onClick={() => setMenuOpen(false)}
              >
                <TargetIcon />
                Match Suggestions
              </NavLink>
            </li>

            <li>
              <NavLink
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                to="/my-reports.html"
                onClick={() => setMenuOpen(false)}
              >
                <ClipboardIcon />
                My Reports
              </NavLink>
            </li>

            {isAdmin && (
              <li>
                <NavLink
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  to="/admin.html"
                  onClick={() => setMenuOpen(false)}
                >
                  <ShieldIcon />
                  Admin
                </NavLink>
              </li>
            )}
          </ul>

          <div className="topbar-right">
            <span className="user-chip">
              <UserIcon />
              <span>{user?.name || '—'}</span>
            </span>

            <button type="button" className="btn btn-small btn-outline" onClick={handleLogout}>
              <LogoutIcon />
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

