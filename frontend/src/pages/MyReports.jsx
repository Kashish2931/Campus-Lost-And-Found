import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import { ClipboardIcon, LockIcon, PinIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { fetchItems, getClaims, getLocalItems, updateItem } from '../services/itemService';
import { formatDate, formatTimestamp, getCreatedTime, statusLabel } from '../utils/matching';

export default function MyReports() {
  const { user } = useAuth();
  const [items, setItems] = useState(() => getLocalItems());
  const [claims, setClaims] = useState(() => getClaims());
  const [loading, setLoading] = useState(() => getLocalItems().length === 0);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    document.title = 'My Reports — Campus Lost & Found';
  }, []);

  const loadData = useCallback(async () => {
    try {
      const liveItems = await fetchItems();
      setItems(liveItems);
    } catch (err) {
      console.warn('MyReports live sync notice:', err.message);
    } finally {
      setClaims(getClaims());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const myReports = useMemo(() => {
    if (!user) return [];
    return items
      .filter(
        (item) =>
          item.postedBy &&
          (String(item.postedBy.id) === String(user.id) ||
            (user.email && item.postedBy.email === user.email))
      )
      .sort((a, b) => getCreatedTime(b) - getCreatedTime(a));
  }, [items, user]);

  const myClaims = useMemo(() => {
    if (!user) return [];
    return claims
      .filter(
        (c) =>
          String(c.claimantId) === String(user.id) ||
          (user.name && c.claimantName === user.name)
      )
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [claims, user]);

  const handleMarkReturned = async (item) => {
    if (!item || item.status !== 'verified') return;

    try {
      await updateItem(item.id, { status: 'returned' });
      if (item.matchedWithId) {
        const other = items.find((i) => String(i.id) === String(item.matchedWithId));
        if (other && other.status !== 'returned') {
          await updateItem(other.id, { status: 'returned' });
        }
      }
      setItems(getLocalItems());
      setAlert({
        type: 'success',
        message: 'Item marked as returned! The reports are now resolved.'
      });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.message || 'Unable to mark item as returned.'
      });
    }
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <section className="page-head">
          <div className="page-icon" aria-hidden="true">
            <ClipboardIcon />
          </div>

          <h1>My Reports &amp; Claims</h1>
          <p>Track the items you have posted and claims submitted for verification.</p>
        </section>

        {alert && (
          <div className={`alert alert-${alert.type}`} role="alert">
            {alert.message}
          </div>
        )}

        <section className="section panel">
          <div className="section-head">
            <h2>My Posted Reports</h2>
            <p>Your lost and found reports and where each one stands in the return process.</p>
          </div>

          {loading ? (
            <Loading message="Loading your reports..." />
          ) : myReports.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <ClipboardIcon />
              </div>
              <h3>You have no reports yet</h3>
              <p>Post a lost or found item to track it here.</p>
              <div style={{ marginTop: 14, display: 'flex', gap: 10, justifyContent: 'center' }}>
                <Link className="btn btn-small" to="/post-item.html?type=lost">
                  Post Lost Item
                </Link>
                <Link className="btn btn-small btn-outline" to="/post-item.html?type=found">
                  Post Found Item
                </Link>
              </div>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Lost / Found</th>
                    <th>Date</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {myReports.map((item) => {
                    const isLost = item.type === 'lost';
                    const canReturn = item.status === 'verified';
                    return (
                      <tr key={item.id}>
                        <td className="table-item">
                          <strong>{item.itemName}</strong>
                        </td>
                        <td>
                          <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
                            {isLost ? 'LOST' : 'FOUND'}
                          </span>
                        </td>
                        <td>{formatDate(item.date)}</td>
                        <td>
                          <PinIcon /> {item.location}
                        </td>
                        <td>
                          <span className={`badge badge-status badge-status-${item.status || 'open'}`}>
                            {statusLabel(item)}
                          </span>
                        </td>
                        <td>
                          {canReturn && (
                            <button
                              type="button"
                              className="btn btn-small btn-success"
                              onClick={() => handleMarkReturned(item)}
                            >
                              Mark as Returned
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="section panel">
          <div className="section-head">
            <h2>My Submitted Claims</h2>
            <p>
              Claims submitted from Match Suggestions (stored locally in this browser for manual/admin verification).
            </p>
          </div>

          {myClaims.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <LockIcon />
              </div>
              <h3>No claims submitted</h3>
              <p>
                Visit Match Suggestions to compare lost and found reports and submit a verification claim.
              </p>
              <div style={{ marginTop: 14 }}>
                <Link className="btn btn-small btn-outline" to="/matches.html">
                  Go to Match Suggestions
                </Link>
              </div>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Lost Item</th>
                    <th>Found Item</th>
                    <th>Submitted Detail</th>
                    <th>When</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myClaims.map((claim) => {
                    const lost = items.find((i) => String(i.id) === String(claim.lostItemId));
                    const found = items.find((i) => String(i.id) === String(claim.foundItemId));
                    const badgeClass =
                      claim.status === 'pending'
                        ? 'badge-status-claim-requested'
                        : claim.status === 'approved'
                          ? 'badge-status-verified'
                          : 'badge-status-returned';
                    return (
                      <tr key={claim.id}>
                        <td className="table-item">
                          <strong>{lost ? lost.itemName : 'Item removed'}</strong>
                        </td>
                        <td>{found ? found.itemName : 'Item removed'}</td>
                        <td className="claim-detail">{claim.answer || '—'}</td>
                        <td>{formatTimestamp(claim.createdAt)}</td>
                        <td>
                          <span className={`badge ${badgeClass}`}>
                            {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

