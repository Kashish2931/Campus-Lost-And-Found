import { useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import {
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  DatabaseIcon,
  EditIcon,
  FileTextIcon,
  GridIcon,
  InboxIcon,
  LockIcon,
  PackageIcon,
  PinIcon,
  RefreshIcon,
  TargetIcon,
  TrashIcon,
  UserCheckIcon,
  UserXIcon,
  UsersIcon,
  XCircleIcon
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { getUserRole } from '../services/authService';
import {
  addActivityLog,
  deleteItem,
  ensureLocalAdminCatalog,
  fetchItems,
  getActivityLog,
  getClaims,
  getLocalItems,
  getLocalUsers,
  saveClaims,
  saveLocalItems,
  saveLocalUsers,
  updateItem
} from '../services/itemService';
import { CATEGORIES, COLORS, LOCATIONS } from '../utils/constants';
import {
  formatDate,
  formatTimestamp,
  getCreatedTime,
  getMatchScore,
  matchStrength,
  statusLabel,
  timeAgo
} from '../utils/matching';

export default function Admin() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [items, setItems] = useState(() => getLocalItems());
  const [users, setUsers] = useState(() => getLocalUsers());
  const [claims, setClaims] = useState(() => getClaims());
  const [activityLog, setActivityLog] = useState(() => getActivityLog());
  const [loading, setLoading] = useState(() => getLocalItems().length === 0);
  const [alert, setAlert] = useState(null);

  // Reports filters
  const [reportSearch, setReportSearch] = useState('');
  const [reportType, setReportType] = useState('');
  const [reportStatus, setReportStatus] = useState('');

  // Claims filter
  const [claimFilter, setClaimFilter] = useState('pending');

  // Data tab selects
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedReportId, setSelectedReportId] = useState('');

  // Modals
  const [confirmState, setConfirmState] = useState(null);
  const [editReport, setEditReport] = useState(null);
  const [editAlert, setEditAlert] = useState('');

  useEffect(() => {
    document.title = 'Admin Panel — Campus Lost & Found';
  }, []);

  const refreshLocalState = useCallback(() => {
    setItems(getLocalItems());
    setUsers(ensureLocalAdminCatalog(currentUser));
    setClaims(getClaims());
    setActivityLog(getActivityLog());
  }, [currentUser]);

  const syncReports = useCallback(async () => {
    try {
      const liveItems = await fetchItems();
      setItems(liveItems);
    } catch (err) {
      console.warn('Admin live sync notice:', err.message);
    } finally {
      refreshLocalState();
      setLoading(false);
    }
  }, [refreshLocalState]);

  useEffect(() => {
    syncReports();
  }, [syncReports]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      setConfirmState(null);
      setEditReport(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const lostItems = items.filter((i) => i.type === 'lost');
    const foundItems = items.filter((i) => i.type === 'found');
    const returned = items.filter((i) => i.status === 'returned');
    const pendingClaims = claims.filter((c) => c.status === 'pending');

    let activeMatches = 0;
    const matchPairs = [];
    lostItems.forEach((lost) => {
      foundItems.forEach((found) => {
        if (lost.status !== 'returned' && found.status !== 'returned') {
          const result = getMatchScore(lost, found);
          if (result.score > 0) {
            activeMatches += 1;
            matchPairs.push({ lost, found, score: result.score });
          }
        }
      });
    });
    matchPairs.sort((a, b) => b.score - a.score);

    return {
      userCount: users.length,
      lostCount: lostItems.length,
      foundCount: foundItems.length,
      activeMatches,
      pendingClaimsCount: pendingClaims.length,
      returnedCount: returned.length,
      matchPairs
    };
  }, [items, users, claims]);

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const aAdmin = getUserRole(a) === 'admin';
      const bAdmin = getUserRole(b) === 'admin';
      if (aAdmin && !bAdmin) return -1;
      if (bAdmin && !aAdmin) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [users]);

  const filteredReports = useMemo(() => {
    const search = reportSearch.trim().toLowerCase();
    return [...items]
      .sort((a, b) => getCreatedTime(b) - getCreatedTime(a))
      .filter((item) => {
        const haystack = [
          item.itemName,
          item.category,
          item.color,
          item.location,
          item.postedBy?.name,
          item.description
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        const matchesSearch = search === '' || haystack.includes(search);
        const matchesType = reportType === '' || item.type === reportType;
        const matchesStatus = reportStatus === '' || (item.status || 'open') === reportStatus;
        return matchesSearch && matchesType && matchesStatus;
      });
  }, [items, reportSearch, reportType, reportStatus]);

  const filteredClaims = useMemo(() => {
    return [...claims]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .filter((c) => claimFilter === 'all' || c.status === claimFilter);
  }, [claims, claimFilter]);

  const logAction = (action, details) => {
    addActivityLog(action, details);
    setActivityLog(getActivityLog());
  };

  /* ---------- User Actions ---------- */
  const handleToggleUserActive = (targetUser) => {
    if (!targetUser || !currentUser || String(targetUser.id) === String(currentUser.id)) return;
    const nextActive = targetUser.active === false;
    const nextUsers = users.map((u) =>
      String(u.id) === String(targetUser.id) ? { ...u, active: nextActive } : u
    );
    saveLocalUsers(nextUsers);
    setUsers(nextUsers);
    logAction(
      nextActive ? 'User activated' : 'User deactivated',
      `${targetUser.name} (${targetUser.email})`
    );
  };

  const askDeleteUser = (targetUser) => {
    if (!targetUser) return;
    if (currentUser && String(targetUser.id) === String(currentUser.id)) {
      setAlert({ type: 'error', message: 'You cannot delete your own admin account.' });
      return;
    }

    setConfirmState({
      title: 'Delete user?',
      message: `Delete "${targetUser.name}" (${targetUser.email})? They will no longer be able to log in from the local catalog. Their reports stay in the system. This cannot be undone.`,
      onConfirm: () => {
        const nextUsers = users.filter((u) => String(u.id) !== String(targetUser.id));
        saveLocalUsers(nextUsers);
        setUsers(nextUsers);
        logAction('User deleted', `${targetUser.name} (${targetUser.email})`);
        setAlert({ type: 'success', message: `User "${targetUser.name}" deleted.` });
      }
    });
  };

  /* ---------- Report Actions ---------- */
  const handleAdminMarkReturned = async (item) => {
    if (!item) return;
    try {
      await updateItem(item.id, { status: 'returned' });
      const linkedIds = [String(item.id)];
      if (item.matchedWithId) {
        linkedIds.push(String(item.matchedWithId));
        const other = items.find((i) => String(i.id) === String(item.matchedWithId));
        if (other && other.status !== 'returned') {
          await updateItem(other.id, { status: 'returned' });
        }
      }

      const nextClaims = claims.map((c) => {
        if (c.status === 'pending' && linkedIds.includes(String(c.lostItemId))) {
          return {
            ...c,
            status: 'rejected',
            decidedAt: Date.now(),
            decidedBy: currentUser?.name || 'Admin'
          };
        }
        return c;
      });
      saveClaims(nextClaims);
      setClaims(nextClaims);
      setItems(getLocalItems());
      logAction('Report marked returned', `${item.itemName} marked as returned by admin.`);
      setAlert({ type: 'success', message: `"${item.itemName}" marked as returned.` });
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Failed to update report.' });
    }
  };

  const askDeleteReport = (item) => {
    if (!item) return;
    setConfirmState({
      title: 'Delete report?',
      message: `Delete the ${item.type.toUpperCase()} report "${item.itemName}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await deleteItem(item.id);
          setItems(getLocalItems());
          logAction('Report deleted', `${item.itemName} (${item.type})`);
          setAlert({ type: 'success', message: `Report "${item.itemName}" deleted.` });
        } catch (err) {
          setAlert({ type: 'error', message: err.message || 'Failed to delete report.' });
        }
      }
    });
  };

  const handleClearResolvedReports = () => {
    const resolved = items.filter((i) => i.status === 'verified' || i.status === 'returned');
    if (resolved.length === 0) {
      setAlert({ type: 'error', message: 'There are no resolved reports to remove.' });
      return;
    }

    setConfirmState({
      title: 'Remove resolved reports?',
      message: `Delete all ${resolved.length} verified / returned report(s)? This cannot be undone.`,
      onConfirm: async () => {
        for (const r of resolved) {
          await deleteItem(r.id).catch(() => {});
        }
        setItems(getLocalItems());
        logAction('Reports cleared', `Removed ${resolved.length} resolved report(s).`);
        setAlert({ type: 'success', message: `${resolved.length} resolved report(s) removed.` });
      }
    });
  };

  const openEditModal = (item) => {
    setEditAlert('');
    setEditReport({
      id: item.id,
      itemName: item.itemName || '',
      category: item.category || '',
      color: item.color || '',
      location: item.location || '',
      date: item.date || '',
      description: item.description || ''
    });
  };

  const handleSaveEdit = async () => {
    if (!editReport) return;
    const trimmedName = editReport.itemName.trim();
    const trimmedDesc = editReport.description.trim();

    if (
      !trimmedName ||
      !editReport.category ||
      !editReport.color ||
      !editReport.location ||
      !editReport.date ||
      !trimmedDesc
    ) {
      setEditAlert('All fields are required.');
      return;
    }

    try {
      await updateItem(editReport.id, {
        title: trimmedName,
        itemName: trimmedName,
        category: editReport.category,
        color: editReport.color,
        location: editReport.location,
        date: editReport.date,
        description: trimmedDesc
      });
      setItems(getLocalItems());
      logAction('Report edited', `${trimmedName} edited by admin.`);
      setAlert({ type: 'success', message: 'Report updated.' });
      setEditReport(null);
    } catch (err) {
      setEditAlert(err.message || 'Unable to save report changes.');
    }
  };

  /* ---------- Claims Actions ---------- */
  const handleApproveClaim = async (claim) => {
    if (!claim || claim.status !== 'pending') return;
    const lost = items.find((i) => String(i.id) === String(claim.lostItemId));
    const found = items.find((i) => String(i.id) === String(claim.foundItemId));

    if ((lost && lost.status === 'returned') || (found && found.status === 'returned')) {
      setAlert({ type: 'error', message: 'Cannot approve: one of the reports is already Returned.' });
      return;
    }

    if (lost && found) {
      await updateItem(lost.id, { status: 'verified', matchedWithId: found.id }).catch(() => {});
      await updateItem(found.id, { status: 'verified', matchedWithId: lost.id }).catch(() => {});
      setItems(getLocalItems());
    }

    const nextClaims = claims.map((c) =>
      String(c.id) === String(claim.id)
        ? {
            ...c,
            status: 'approved',
            decidedAt: Date.now(),
            decidedBy: currentUser?.name || 'Admin'
          }
        : c
    );
    saveClaims(nextClaims);
    setClaims(nextClaims);
    logAction(
      'Claim approved',
      `Claim by ${claim.claimantName} for "${lost ? lost.itemName : 'item'}" approved.`
    );
    setAlert({ type: 'success', message: 'Claim approved — the reports are now Verified.' });
  };

  const handleRejectClaim = async (claim) => {
    if (!claim || claim.status !== 'pending') return;
    const lost = items.find((i) => String(i.id) === String(claim.lostItemId));
    const found = items.find((i) => String(i.id) === String(claim.foundItemId));

    if (lost && lost.status === 'claim-requested') {
      await updateItem(lost.id, { status: 'match-found' }).catch(() => {});
    }
    if (found && found.status === 'claim-requested') {
      await updateItem(found.id, { status: 'match-found' }).catch(() => {});
    }
    setItems(getLocalItems());

    const nextClaims = claims.map((c) =>
      String(c.id) === String(claim.id)
        ? {
            ...c,
            status: 'rejected',
            decidedAt: Date.now(),
            decidedBy: currentUser?.name || 'Admin'
          }
        : c
    );
    saveClaims(nextClaims);
    setClaims(nextClaims);
    logAction(
      'Claim rejected',
      `Claim by ${claim.claimantName} for "${lost ? lost.itemName : 'item'}" rejected.`
    );
    setAlert({ type: 'success', message: 'Claim rejected — the reports are back to Match Found.' });
  };

  /* ---------- Data Tab Actions ---------- */
  const askDeleteSelectedUser = () => {
    const target = users.find((u) => String(u.id) === String(selectedUserId));
    if (!target) {
      setAlert({ type: 'error', message: 'Please choose a user first.' });
      return;
    }
    askDeleteUser(target);
  };

  const askDeleteSelectedReport = () => {
    const target = items.find((i) => String(i.id) === String(selectedReportId));
    if (!target) {
      setAlert({ type: 'error', message: 'Please choose a report first.' });
      return;
    }
    askDeleteReport(target);
  };

  const askClearAllReports = () => {
    if (items.length === 0) {
      setAlert({ type: 'error', message: 'There are no reports to clear.' });
      return;
    }
    const count = items.length;
    setConfirmState({
      title: 'Clear local cached reports?',
      message: `Clear all ${count} cached reports in LocalStorage? (Production MongoDB records remain untouched.)`,
      onConfirm: () => {
        saveLocalItems([]);
        setItems([]);
        logAction('Reports cleared', `All ${count} cached reports cleared.`);
        setAlert({ type: 'success', message: 'Cached reports cleared.' });
      }
    });
  };

  const askClearUsersExceptAdmin = () => {
    const toRemove = users.filter((u) => !currentUser || String(u.id) !== String(currentUser.id)).length;
    if (toRemove === 0) {
      setAlert({ type: 'error', message: 'There are no other users to remove.' });
      return;
    }
    setConfirmState({
      title: 'Clear all users except admin?',
      message: `Delete all ${toRemove} local user catalog account(s)? Your admin account stays. This cannot be undone.`,
      onConfirm: () => {
        const kept = users.filter((u) => currentUser && String(u.id) === String(currentUser.id));
        saveLocalUsers(kept);
        setUsers(kept);
        logAction('Users cleared', `Removed ${toRemove} user account(s).`);
        setAlert({ type: 'success', message: `${toRemove} user account(s) removed.` });
      }
    });
  };

  const askResetDemoData = () => {
    setConfirmState({
      title: 'Reset local demo cache?',
      message: 'Replace local browser cache with sample demo users and reports? Your admin session stays logged in.',
      onConfirm: () => {
        const demoUsers = [
          { id: 9001, name: 'Priya Sharma', email: 'priya@campus.edu', role: 'user', active: true, createdAt: Date.now() - 900000 },
          { id: 9002, name: 'Rahul Verma', email: 'rahul@campus.edu', role: 'user', active: true, createdAt: Date.now() - 800000 },
          { id: 9003, name: 'Sneha Iyer', email: 'sneha@campus.edu', role: 'user', active: true, createdAt: Date.now() - 700000 }
        ];
        if (currentUser) demoUsers.unshift(currentUser);

        const now = new Date();
        const day = (n) => new Date(now.getTime() - n * 86400000).toISOString().slice(0, 10);

        const demoItems = [
          {
            id: 9101,
            type: 'lost',
            title: 'Black leather wallet',
            itemName: 'Black leather wallet',
            category: 'Bags & Backpacks',
            color: 'Black',
            location: 'Library',
            date: day(1),
            description: 'Black leather wallet left near the reading tables.',
            verificationDetail: '',
            postedBy: { id: 9001, name: 'Priya Sharma' },
            status: 'match-found',
            createdAt: Date.now() - 500000
          },
          {
            id: 9102,
            type: 'found',
            title: 'Black leather wallet',
            itemName: 'Black leather wallet',
            category: 'Bags & Backpacks',
            color: 'Black',
            location: 'Library',
            date: day(0),
            description: 'Found a black wallet in the library.',
            verificationDetail: 'One college ID was inside the wallet.',
            postedBy: { id: 9002, name: 'Rahul Verma' },
            status: 'match-found',
            createdAt: Date.now() - 400000
          },
          {
            id: 9103,
            type: 'lost',
            title: 'Blue water bottle',
            itemName: 'Blue water bottle',
            category: 'Bottles & Lunchboxes',
            color: 'Blue',
            location: 'Canteen',
            date: day(2),
            description: 'Blue steel water bottle with a sticker.',
            verificationDetail: '',
            postedBy: { id: 9003, name: 'Sneha Iyer' },
            status: 'open',
            createdAt: Date.now() - 300000
          },
          {
            id: 9104,
            type: 'found',
            title: 'Scientific calculator',
            itemName: 'Scientific calculator',
            category: 'Electronics',
            color: 'Black',
            location: 'Lecture Halls',
            date: day(2),
            description: 'Casio calculator found under a seat.',
            verificationDetail: 'The calculator had a name sticker on the back.',
            postedBy: { id: 9001, name: 'Priya Sharma' },
            status: 'open',
            createdAt: Date.now() - 200000
          }
        ];

        saveLocalUsers(demoUsers);
        saveLocalItems(demoItems);
        saveClaims([]);
        setUsers(demoUsers);
        setItems(demoItems);
        setClaims([]);
        logAction('Demo data reset', 'Demo users and reports recreated in local cache by admin.');
        setAlert({ type: 'success', message: 'Local demo cache reset complete.' });
      }
    });
  };

  const renderActivityIcon = (action) => {
    const map = {
      'User deleted': <TrashIcon />,
      'User deactivated': <UserXIcon />,
      'User activated': <UserCheckIcon />,
      'Report deleted': <TrashIcon />,
      'Report edited': <EditIcon />,
      'Report marked returned': <CheckCircleIcon />,
      'Claim approved': <CheckCircleIcon />,
      'Claim rejected': <XCircleIcon />,
      'Reports cleared': <TrashIcon />,
      'Users cleared': <UsersIcon />,
      'Demo data reset': <RefreshIcon />
    };
    return map[action] || <FileTextIcon />;
  };

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: <GridIcon /> },
    { key: 'users', label: 'Users', icon: <UsersIcon /> },
    { key: 'reports', label: 'Reports', icon: <FileTextIcon /> },
    { key: 'claims', label: 'Claims', icon: <LockIcon /> },
    { key: 'matches', label: 'Matches', icon: <TargetIcon /> },
    { key: 'data', label: 'Data', icon: <DatabaseIcon /> }
  ];

  return (
    <div className="app-shell admin-body">
      <Navbar variant="admin" />

      <main className="container">
        <header className="admin-head">
          <h1>Admin Panel</h1>
          <p>
            Manage users, reports, claims and app data.
          </p>
        </header>

        {alert && (
          <div id="adminAlert" className={`alert alert-${alert.type}`} role="alert">
            {alert.message}
          </div>
        )}

        <nav className="admin-tabs" aria-label="Admin sections">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`admin-tab${activeTab === tab.key ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {loading ? (
          <Loading message="Loading admin panel..." />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <section id="tabDashboard" className="admin-section">
                <div className="stat-grid">
                  <div className="stat-card">
                    <div className="stat-icon">
                      <UsersIcon />
                    </div>
                    <div className="stat-num">{stats.userCount}</div>
                    <div className="stat-label">Total Users</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon stat-lost">
                      <PackageIcon />
                    </div>
                    <div className="stat-num">{stats.lostCount}</div>
                    <div className="stat-label">Lost Reports</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon stat-found">
                      <InboxIcon />
                    </div>
                    <div className="stat-num">{stats.foundCount}</div>
                    <div className="stat-label">Found Reports</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon stat-match">
                      <TargetIcon />
                    </div>
                    <div className="stat-num">{stats.activeMatches}</div>
                    <div className="stat-label">Active Matches</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon stat-returned">
                      <ClockIcon />
                    </div>
                    <div className="stat-num">{stats.pendingClaimsCount}</div>
                    <div className="stat-label">Pending Claims</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon stat-found">
                      <CheckCircleIcon />
                    </div>
                    <div className="stat-num">{stats.returnedCount}</div>
                    <div className="stat-label">Returned Items</div>
                  </div>
                </div>

                <section className="panel" style={{ marginTop: 24 }}>
                  <div className="section-head">
                    <h2>Latest Admin Activity</h2>
                    <p>The most recent actions performed in this admin panel.</p>
                  </div>

                  {activityLog.length === 0 ? (
                    <p className="empty-state">No admin actions logged yet.</p>
                  ) : (
                    <ul className="activity-list">
                      {activityLog.slice(0, 8).map((entry) => (
                        <li key={entry.id} className="activity-item">
                          <span className="activity-icon">{renderActivityIcon(entry.action)}</span>
                          <div className="activity-text">
                            <strong>{entry.action}</strong>
                            <span>{entry.details}</span>
                          </div>
                          <span className="activity-time">{timeAgo(entry.timestamp)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </section>
            )}

            {activeTab === 'users' && (
              <section id="tabUsers" className="admin-section">
                <div className="section-head">
                  <h2>User Management</h2>
                  <p>Cached campus user catalog. You can activate / deactivate or remove local entries.</p>
                </div>

                <p className="result-count">
                  {sortedUsers.length === 1 ? '1 user' : `${sortedUsers.length} users`}
                </p>

                <div className="table-scroll">
                  <table className="reports-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedUsers.map((u) => {
                        const isSelf = currentUser && String(u.id) === String(currentUser.id);
                        const isAdminUser = getUserRole(u) === 'admin';
                        const active = u.active !== false;
                        return (
                          <tr key={u.id}>
                            <td className="table-item">
                              <strong>{u.name}</strong>
                            </td>
                            <td>{u.email}</td>
                            <td>
                              <span
                                className={`badge ${
                                  isAdminUser ? 'badge-role-admin' : 'badge-role-user'
                                }`}
                              >
                                {isAdminUser ? 'ADMIN' : 'USER'}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  active ? 'badge-active' : 'badge-inactive'
                                }`}
                              >
                                {active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td>
                              {isSelf ? (
                                <span className="match-note">(your account)</span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className={`btn btn-small ${
                                      active ? 'btn-warn' : 'btn-success'
                                    }`}
                                    onClick={() => handleToggleUserActive(u)}
                                  >
                                    {active ? 'Deactivate' : 'Activate'}
                                  </button>{' '}
                                  <button
                                    type="button"
                                    className="btn btn-small btn-danger"
                                    onClick={() => askDeleteUser(u)}
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'reports' && (
              <section id="tabReports" className="admin-section">
                <div className="section-head">
                  <h2>Report Management</h2>
                  <p>Every lost and found report. Search, filter, edit, delete or mark items as returned.</p>
                </div>

                <div className="filter-row">
                  <span className="filter-label">Search:</span>
                  <input
                    type="search"
                    className="admin-search"
                    placeholder="Item name, category, location, reporter…"
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                  />
                  <select
                    className="filter-select"
                    aria-label="Filter by type"
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                  >
                    <option value="">All types</option>
                    <option value="lost">Lost</option>
                    <option value="found">Found</option>
                  </select>
                  <select
                    className="filter-select"
                    aria-label="Filter by status"
                    value={reportStatus}
                    onChange={(e) => setReportStatus(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    <option value="open">Open</option>
                    <option value="match-found">Match Found</option>
                    <option value="claim-requested">Claim Requested</option>
                    <option value="verified">Verified</option>
                    <option value="returned">Returned</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-small btn-danger-outline"
                    onClick={handleClearResolvedReports}
                  >
                    <TrashIcon />
                    Remove resolved reports
                  </button>
                </div>

                <p className="result-count">
                  {filteredReports.length === 1
                    ? '1 report'
                    : `${filteredReports.length} reports`}
                </p>

                <div className="table-scroll">
                  <table className="reports-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Type</th>
                        <th>Category</th>
                        <th>Location</th>
                        <th>Date</th>
                        <th>Reporter</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.length === 0 ? (
                        <tr>
                          <td colSpan={8}>
                            <div className="empty-state">No reports match your filters.</div>
                          </td>
                        </tr>
                      ) : (
                        filteredReports.map((item) => {
                          const isLost = item.type === 'lost';
                          return (
                            <tr key={item.id}>
                              <td className="table-item">
                                <strong>{item.itemName}</strong>
                              </td>
                              <td>
                                <span
                                  className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}
                                >
                                  {isLost ? 'LOST' : 'FOUND'}
                                </span>
                              </td>
                              <td>{item.category}</td>
                              <td>
                                <PinIcon /> {item.location}
                              </td>
                              <td>{formatDate(item.date)}</td>
                              <td>{item.postedBy?.name || 'Campus Member'}</td>
                              <td>
                                <span
                                  className={`badge badge-status badge-status-${
                                    item.status || 'open'
                                  }`}
                                >
                                  {statusLabel(item)}
                                </span>
                              </td>
                              <td className="action-cell">
                                <button
                                  type="button"
                                  className="btn btn-small"
                                  onClick={() => openEditModal(item)}
                                >
                                  <EditIcon /> Edit
                                </button>{' '}
                                <button
                                  type="button"
                                  className="btn btn-small btn-success"
                                  onClick={() => handleAdminMarkReturned(item)}
                                >
                                  <CheckCircleIcon /> Return
                                </button>{' '}
                                <button
                                  type="button"
                                  className="btn btn-small btn-danger"
                                  onClick={() => askDeleteReport(item)}
                                >
                                  <TrashIcon /> Delete
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'claims' && (
              <section id="tabClaims" className="admin-section">
                <div className="section-head">
                  <h2>Claim Management</h2>
                  <p>
                    Claims submitted by users after their answer matched the finder&apos;s private detail. You approve or reject them.
                  </p>
                </div>

                <div className="filter-row">
                  <span className="filter-label">Show:</span>
                  {[
                    { key: 'pending', label: 'Pending', icon: <ClockIcon /> },
                    { key: 'approved', label: 'Approved', icon: <CheckCircleIcon /> },
                    { key: 'rejected', label: 'Rejected', icon: <XCircleIcon /> },
                    { key: 'all', label: 'All', icon: null }
                  ].map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      className={`chip${claimFilter === chip.key ? ' active' : ''}`}
                      onClick={() => setClaimFilter(chip.key)}
                    >
                      {chip.icon}
                      {chip.label}
                    </button>
                  ))}
                </div>

                <p className="result-count">
                  {filteredClaims.length === 1
                    ? '1 claim'
                    : `${filteredClaims.length} claims`}
                </p>

                <div className="table-scroll">
                  <table className="reports-table">
                    <thead>
                      <tr>
                        <th>Claimant</th>
                        <th>Lost item</th>
                        <th>Found item</th>
                        <th>Claimant&apos;s answer</th>
                        <th>Answer matched</th>
                        <th>Private detail</th>
                        <th>When</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClaims.length === 0 ? (
                        <tr>
                          <td colSpan={9}>
                            <div className="empty-state">No claims in this view.</div>
                          </td>
                        </tr>
                      ) : (
                        filteredClaims.map((claim) => {
                          const lost = items.find(
                            (i) => String(i.id) === String(claim.lostItemId)
                          );
                          const found = items.find(
                            (i) => String(i.id) === String(claim.foundItemId)
                          );
                          const pending = claim.status === 'pending';

                          return (
                            <tr key={claim.id}>
                              <td className="table-item">
                                <strong>{claim.claimantName}</strong>
                              </td>
                              <td>{lost ? lost.itemName : <em>item removed</em>}</td>
                              <td>{found ? found.itemName : <em>item removed</em>}</td>
                              <td className="claim-detail">{claim.answer || '—'}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    claim.autoVerified ? 'badge-active' : 'badge-inactive'
                                  }`}
                                >
                                  {claim.autoVerified ? (
                                    <>
                                      <CheckIcon /> Yes
                                    </>
                                  ) : (
                                    <>
                                      <CloseIcon /> No
                                    </>
                                  )}
                                </span>
                              </td>
                              <td className="claim-detail">
                                {found?.verificationDetail || '—'}
                              </td>
                              <td>{formatTimestamp(claim.createdAt)}</td>
                              <td>
                                {pending ? (
                                  <span className="badge badge-status-claim-requested">
                                    Pending
                                  </span>
                                ) : claim.status === 'approved' ? (
                                  <span className="badge badge-status-verified">Approved</span>
                                ) : (
                                  <span className="badge badge-status-returned">Rejected</span>
                                )}
                              </td>
                              <td className="action-cell">
                                {pending ? (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-small btn-success"
                                      onClick={() => handleApproveClaim(claim)}
                                    >
                                      <CheckIcon /> Approve
                                    </button>{' '}
                                    <button
                                      type="button"
                                      className="btn btn-small btn-danger"
                                      onClick={() => handleRejectClaim(claim)}
                                    >
                                      <CloseIcon /> Reject
                                    </button>
                                  </>
                                ) : (
                                  <span className="match-note">
                                    Decided by {claim.decidedBy || 'admin'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'matches' && (
              <section id="tabMatches" className="admin-section">
                <div className="section-head">
                  <h2>Match Overview</h2>
                  <p>
                    Every lost × found pair that scored above 0, with its strength and current status.
                  </p>
                </div>

                <p className="result-count">
                  {stats.matchPairs.length === 1
                    ? '1 active match pair'
                    : `${stats.matchPairs.length} active match pairs`}
                </p>

                <div className="table-scroll">
                  <table className="reports-table">
                    <thead>
                      <tr>
                        <th>Lost item</th>
                        <th>Found item</th>
                        <th>Score</th>
                        <th>Strength</th>
                        <th>Lost status</th>
                        <th>Found status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.matchPairs.length === 0 ? (
                        <tr>
                          <td colSpan={6}>
                            <div className="empty-state">No match pairs yet.</div>
                          </td>
                        </tr>
                      ) : (
                        stats.matchPairs.map((pair) => {
                          const strength = matchStrength(pair.score);
                          return (
                            <tr key={`${pair.lost.id}-${pair.found.id}`}>
                              <td className="table-item">
                                <strong>{pair.lost.itemName}</strong>
                              </td>
                              <td className="table-item">
                                <strong>{pair.found.itemName}</strong>
                              </td>
                              <td>
                                <span className="score-pill">{pair.score}/10</span>
                              </td>
                              <td>
                                <span className={`match-strength ${strength.className}`}>
                                  {strength.label}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`badge badge-status badge-status-${
                                    pair.lost.status || 'open'
                                  }`}
                                >
                                  {statusLabel(pair.lost)}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`badge badge-status badge-status-${
                                    pair.found.status || 'open'
                                  }`}
                                >
                                  {statusLabel(pair.found)}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'data' && (
              <section id="tabData" className="admin-section">
                <div className="section-head">
                  <h2>Data Management</h2>
                  <p>
                    Data operations. Every destructive action asks for confirmation.
                  </p>
                </div>

                <div className="data-grid">
                  <div className="data-card">
                    <h3>
                      <TrashIcon />
                      Delete a user
                    </h3>
                    <p>Remove one user from the local catalog. Reports posted by them are kept.</p>
                    <select
                      className="admin-select"
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                    >
                      <option value="">— choose a user —</option>
                      {users
                        .filter((u) => !currentUser || String(u.id) !== String(currentUser.id))
                        .map((u) => (
                          <option key={u.id} value={String(u.id)}>
                            {u.name} ({u.email})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={askDeleteSelectedUser}
                    >
                      Delete user
                    </button>
                  </div>

                  <div className="data-card">
                    <h3>
                      <TrashIcon />
                      Delete a report
                    </h3>
                    <p>Remove one individual lost or found report.</p>
                    <select
                      className="admin-select"
                      value={selectedReportId}
                      onChange={(e) => setSelectedReportId(e.target.value)}
                    >
                      <option value="">— choose a report —</option>
                      {items.map((item) => (
                        <option key={item.id} value={String(item.id)}>
                          [{item.type.toUpperCase()}] {item.itemName}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={askDeleteSelectedReport}
                    >
                      Delete report
                    </button>
                  </div>

                  <div className="data-card">
                    <h3>
                      <TrashIcon />
                      Clear cached reports
                    </h3>
                    <p>Clear the browser&apos;s cached list of lost and found reports.</p>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={askClearAllReports}
                    >
                      Clear cached reports
                    </button>
                  </div>

                  <div className="data-card">
                    <h3>
                      <UsersIcon />
                      Clear all users except admin
                    </h3>
                    <p>Remove every regular user from the local catalog. Your admin account is kept.</p>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={askClearUsersExceptAdmin}
                    >
                      Clear users
                    </button>
                  </div>

                  <div className="data-card">
                    <h3>
                      <RefreshIcon />
                      Reset demo cache
                    </h3>
                    <p>Populate local browser cache with sample demo users and reports.</p>
                    <button type="button" className="btn" onClick={askResetDemoData}>
                      Reset demo cache
                    </button>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {confirmState && (
        <div
          id="confirmModal"
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmState(null);
          }}
        >
          <div className="modal modal-small">
            <div className="modal-header">
              <h3 id="confirmTitle">{confirmState.title}</h3>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setConfirmState(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p id="confirmText" className="modal-sub" style={{ marginBottom: 0 }}>
                {confirmState.message}
              </p>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmState(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={async () => {
                  const fn = confirmState.onConfirm;
                  setConfirmState(null);
                  if (fn) await fn();
                }}
              >
                Yes, do it
              </button>
            </div>
          </div>
        </div>
      )}

      {editReport && (
        <div
          id="editModal"
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditReport(null);
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <h3 id="editTitle">
                <EditIcon />
                Edit Report
              </h3>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setEditReport(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {editAlert && (
                <div className="alert alert-error" role="alert">
                  {editAlert}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="editItemName">Item name</label>
                <input
                  type="text"
                  id="editItemName"
                  value={editReport.itemName}
                  onChange={(e) =>
                    setEditReport((prev) => ({ ...prev, itemName: e.target.value }))
                  }
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="editCategory">Category</label>
                  <select
                    id="editCategory"
                    value={editReport.category}
                    onChange={(e) =>
                      setEditReport((prev) => ({ ...prev, category: e.target.value }))
                    }
                  >
                    <option value="">Select a category</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="editColor">Color</label>
                  <select
                    id="editColor"
                    value={editReport.color}
                    onChange={(e) =>
                      setEditReport((prev) => ({ ...prev, color: e.target.value }))
                    }
                  >
                    <option value="">Select a color</option>
                    {COLORS.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="editLocation">Campus zone</label>
                  <select
                    id="editLocation"
                    value={editReport.location}
                    onChange={(e) =>
                      setEditReport((prev) => ({ ...prev, location: e.target.value }))
                    }
                  >
                    <option value="">Select a campus zone</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="editDate">Date</label>
                  <input
                    type="date"
                    id="editDate"
                    value={editReport.date}
                    onChange={(e) =>
                      setEditReport((prev) => ({ ...prev, date: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="editDescription">Description</label>
                <textarea
                  id="editDescription"
                  value={editReport.description}
                  onChange={(e) =>
                    setEditReport((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setEditReport(null)}
              >
                Cancel
              </button>
              <button type="button" className="btn" onClick={handleSaveEdit}>
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer admin />
    </div>
  );
}

