import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="app-shell">
        <main className="container">
          <Loading message="Verifying your session..." />
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/index.html" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard.html" replace />;
  }

  return children;
}

