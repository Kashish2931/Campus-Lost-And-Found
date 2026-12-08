import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ItemCard from '../components/ItemCard';
import Loading from '../components/Loading';
import {
  ArrowRightIcon,
  CategoryIcon,
  CheckCircleIcon,
  ClipboardIcon,
  InboxIcon,
  PackageIcon,
  PinIcon,
  SearchIcon,
  ShieldIcon,
  TargetIcon
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { fetchItems, getLocalItems, updateItem } from '../services/itemService';
import { formatDate, getCreatedTime, getMatchScore, statusLabel } from '../utils/matching';

export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState(() => getLocalItems());
  const [loading, setLoading] = useState(() => getLocalItems().length === 0);
  const [error, setError] = useState('');
  const [alert, setAlert] = useState(() => {
    const posted = searchParams.get('posted');
    if (posted === 'lost') {
      return { type: 'success', message: 'Your lost item report was posted successfully!' };
    }
    if (posted === 'found') {
      return { type: 'success', message: 'Your found item report was posted successfully!' };
    }
    return null;
  });

  useEffect(() => {
    document.title = 'Dashboard — Campus Lost & Found';
  }, []);

  useEffect(() => {
    const posted = searchParams.get('posted');
    if (posted === 'lost' || posted === 'found') {
      setAlert({
        type: 'success',
        message:
          posted === 'lost'
            ? 'Your lost item report was posted successfully!'
            : 'Your found item report was posted successfully!'
      });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadItems = useCallback(async () => {
    try {
      setError('');
      const liveItems = await fetchItems();
      setItems(liveItems);
    } catch (err) {
      if (getLocalItems().length === 0) {
        setError(err.message || 'Unable to load reports from server.');
      }
      console.warn('Dashboard live sync notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const stats = useMemo(() => {
    const lostItems = items.filter((i) => i.type === 'lost');
    const foundItems = items.filter((i) => i.type === 'found');
    const returned = items.filter((i) => i.status === 'returned');

    let activeMatches = 0;
    lostItems
      .filter((i) => i.status !== 'returned')
      .forEach((lost) => {
        foundItems
          .filter((i) => i.status !== 'returned')
          .forEach((found) => {
            if (getMatchScore(lost, found).score > 0) {
              activeMatches += 1;
            }
          });
      });

    return {
      lostCount: lostItems.length,
      foundCount: foundItems.length,
      activeMatches,
      returnedCount: returned.length
    };
  }, [items]);

  const recentReports = useMemo(() => {
    return [...items]
      .sort((a, b) => getCreatedTime(b) - getCreatedTime(a))
      .slice(0, 3);
  }, [items]);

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

      <main className="container" id="top">
        <section className="hero">
          <span className="hero-badge">
            <ShieldIcon />
            Campus community hub
          </span>

          <h1>Welcome back, {user?.name || '—'}</h1>

          <p className="hero-sub">
            Manage your lost and found reports from one place.
          </p>
        </section>

        <section className="stat-row" aria-label="Quick statistics">
          <div className="stat-card">
            <div className="stat-icon stat-lost" aria-hidden="true">
              <PackageIcon />
            </div>
            <div className="stat-num">{stats.lostCount}</div>
            <div className="stat-label">Lost Items</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-found" aria-hidden="true">
              <InboxIcon />
            </div>
            <div className="stat-num">{stats.foundCount}</div>
            <div className="stat-label">Found Items</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-match" aria-hidden="true">
              <TargetIcon />
            </div>
            <div className="stat-num">{stats.activeMatches}</div>
            <div className="stat-label">Active Matches</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-returned" aria-hidden="true">
              <CheckCircleIcon />
            </div>
            <div className="stat-num">{stats.returnedCount}</div>
            <div className="stat-label">Returned Items</div>
          </div>
        </section>

        {alert && (
          <div id="dashAlert" className={`alert alert-${alert.type}`} role="alert" style={{ marginTop: 18 }}>
            {alert.message}
          </div>
        )}

        <section className="section" id="quick" style={{ marginTop: 24 }}>
          <div className="section-head">
            <h2>Quick Actions</h2>
            <p>Everything you can do from the dashboard.</p>
          </div>

          <div className="action-grid">
            <Link className="action-card" to="/post-item.html?type=lost">
              <span className="action-icon lost" aria-hidden="true">
                <PackageIcon />
              </span>
              <h3>Post Lost Item</h3>
              <p>Report an item you have lost on campus and start the search.</p>
              <span className="card-btn">Post Lost Item</span>
            </Link>

            <Link className="action-card" to="/post-item.html?type=found">
              <span className="action-icon found" aria-hidden="true">
                <InboxIcon />
              </span>
              <h3>Post Found Item</h3>
              <p>Report something you found on campus so it can find its way home.</p>
              <span className="card-btn">Post Found Item</span>
            </Link>

            <Link className="action-card" to="/browse.html">
              <span className="action-icon browse" aria-hidden="true">
                <SearchIcon />
              </span>
              <h3>Browse Items</h3>
              <p>Explore every lost &amp; found report with live search and filters.</p>
              <span className="card-btn">Browse Items</span>
            </Link>

            <Link className="action-card" to="/matches.html">
              <span className="action-icon match" aria-hidden="true">
                <TargetIcon />
              </span>
              <h3>Match Suggestions</h3>
              <p>See automatic probable matches, scored out of 10 by our engine.</p>
              <span className="card-btn">View Matches</span>
            </Link>
          </div>
        </section>

        <section className="section panel" id="recent" aria-label="Recent reports">
          <div className="section-head">
            <h2>Recent Reports</h2>
            <p>The latest lost &amp; found items posted on campus.</p>
          </div>

          {loading ? (
            <Loading message="Loading recent reports..." />
          ) : error ? (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          ) : recentReports.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <CategoryIcon />
              </div>
              <h3>No reports yet</h3>
              <p>
                Nothing has been posted so far. Use the Quick Actions above to report the first lost or found item.
              </p>
            </div>
          ) : (
            <div className="item-grid">
              {recentReports.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}

          <p style={{ marginTop: 18, marginBottom: 0 }}>
            <Link className="btn btn-small btn-outline" to="/browse.html">
              Browse all items
              <ArrowRightIcon />
            </Link>
          </p>
        </section>

        <section className="section panel" id="myReports" aria-label="My reports">
          <div className="section-head">
            <h2>My Reports</h2>
            <p>Your reports and where each one stands in the return process.</p>
          </div>

          <div className="table-scroll">
            {myReports.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon" aria-hidden="true">
                  <ClipboardIcon />
                </div>
                <h3>You have no reports yet</h3>
                <p>Use the Quick Actions above to post your first lost or found item.</p>
              </div>
            ) : (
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
            )}
          </div>
        </section>

        <section className="info-strip" role="note">
          <span className="info-strip-icon" aria-hidden="true">
            <TargetIcon />
          </span>

          <div>
            <strong>Smart match suggestions</strong>
            <p>
              When reports are posted, the app scores probable matches:
              category <strong>+3</strong>,
              colour <strong>+2</strong>,
              campus zone <strong>+2</strong>,
              dates within 3 days <strong>+2</strong>,
              shared description keyword <strong>+1</strong> (maximum 10).
              For example <span className="score-pill">8/10 Match</span>.
              Claims are verified with a private detail instead of sharing personal contact info.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

