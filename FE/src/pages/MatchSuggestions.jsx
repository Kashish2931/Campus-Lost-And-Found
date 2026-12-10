import { useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import {
  ArrowLRIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  InfoIcon,
  LockIcon,
  TargetIcon
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import {
  addClaim,
  fetchItems,
  getClaims,
  getLocalItems,
  saveLocalItems,
  updateItem
} from '../services/itemService';
import {
  formatDate,
  getCreatedTime,
  getMatchScore,
  isResolved,
  matchStrength,
  statusLabel,
  verifyClaim
} from '../utils/matching';

function ItemPill({ item, type }) {
  const status = item.status || 'open';
  return (
    <div className={`match-item-pill pill-${type}`}>
      <div className="pill-badges">
        <span className={`badge ${type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
          {type.toUpperCase()}
        </span>
        {status !== 'open' && (
          <span className={`badge badge-status badge-status-${status}`}>
            {statusLabel(item)}
          </span>
        )}
      </div>

      <strong>{item.itemName}</strong>

      <span className="pill-meta">
        {item.category} · {item.color || '—'} · {item.location}
      </span>

      <span className="pill-meta">
        <CalendarIcon /> {formatDate(item.date)} · Posted by{' '}
        {item.postedBy?.name || 'Campus Member'}
      </span>
    </div>
  );
}

export default function MatchSuggestions() {
  const { user } = useAuth();
  const [items, setItems] = useState(() => getLocalItems());
  const [claims, setClaims] = useState(() => getClaims());
  const [loading, setLoading] = useState(() => getLocalItems().length === 0);
  const [selectedLostId, setSelectedLostId] = useState('');
  const [matchAlert, setMatchAlert] = useState(null);

  const [activeClaim, setActiveClaim] = useState(null);
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claimResult, setClaimResult] = useState(null);

  useEffect(() => {
    document.title = 'Match Suggestions — Campus Lost & Found';
  }, []);

  const syncItems = useCallback(async () => {
    try {
      const liveItems = await fetchItems();
      const currentClaims = getClaims();
      const claimedIds = new Set();
      currentClaims.forEach((c) => {
        claimedIds.add(String(c.lostItemId));
        claimedIds.add(String(c.foundItemId));
      });

      let updated = false;
      const cleaned = liveItems.map((item) => {
        if (item.status === 'claim-requested' && !claimedIds.has(String(item.id))) {
          updated = true;
          return { ...item, status: 'match-found' };
        }
        return item;
      });

      if (updated) saveLocalItems(cleaned);
      setItems(cleaned);
      setClaims(currentClaims);
    } catch (err) {
      console.warn('Matches live sync notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncItems();
  }, [syncItems]);

  const lostItems = useMemo(
    () => items.filter((item) => item.type === 'lost' && item.status !== 'returned'),
    [items]
  );

  const foundItems = useMemo(
    () => items.filter((item) => item.type === 'found' && item.status !== 'returned'),
    [items]
  );

  const pairs = useMemo(() => {
    if (lostItems.length === 0 || foundItems.length === 0) return [];

    const chosenLost = lostItems.filter(
      (item) => selectedLostId === '' || String(item.id) === selectedLostId
    );

    const computed = [];
    chosenLost.forEach((lost) => {
      foundItems.forEach((found) => {
        const result = getMatchScore(lost, found);
        if (result.score > 0) {
          computed.push({
            lost,
            found,
            score: result.score,
            max: result.max,
            reasons: result.reasons
          });
        }
      });
    });

    computed.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return getCreatedTime(b.lost) - getCreatedTime(a.lost);
    });

    return computed;
  }, [lostItems, foundItems, selectedLostId]);

  const openClaimModal = async (lost, found) => {
    if (lost.status === 'open' || lost.status === 'match-found') {
      await updateItem(lost.id, { status: 'claim-requested' }).catch(() => {});
    }
    if (found.status === 'open' || found.status === 'match-found') {
      await updateItem(found.id, { status: 'claim-requested' }).catch(() => {});
    }
    setItems(getLocalItems());
    setActiveClaim({ lostId: lost.id, foundId: found.id, lost, found, submitted: false });
    setClaimAnswer('');
    setClaimResult(null);
  };

  const closeClaimModal = useCallback(async () => {
    if (!activeClaim) return;

    if (!activeClaim.submitted) {
      const currentItems = getLocalItems();
      const lost = currentItems.find((i) => String(i.id) === String(activeClaim.lostId));
      const found = currentItems.find((i) => String(i.id) === String(activeClaim.foundId));

      if (lost && lost.status === 'claim-requested') {
        await updateItem(lost.id, { status: 'match-found' }).catch(() => {});
      }
      if (found && found.status === 'claim-requested') {
        await updateItem(found.id, { status: 'match-found' }).catch(() => {});
      }
      setItems(getLocalItems());
    }

    setActiveClaim(null);
  }, [activeClaim]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeClaimModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeClaimModal]);

  const handleSubmitClaim = async () => {
    if (!activeClaim) return;

    const trimmed = claimAnswer.trim();
    if (trimmed === '') {
      setClaimResult({
        type: 'error',
        message: 'Please describe an identifying detail first.'
      });
      return;
    }

    const currentItems = getLocalItems();
    const lost = currentItems.find((i) => String(i.id) === String(activeClaim.lostId));
    const found = currentItems.find((i) => String(i.id) === String(activeClaim.foundId));
    if (!lost || !found) return;

    const result = verifyClaim(found, trimmed);

    if (result.ok) {
      const claim = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        lostItemId: lost.id,
        foundItemId: found.id,
        claimantId: lost.postedBy ? lost.postedBy.id : user?.id || null,
        claimantName: lost.postedBy ? lost.postedBy.name : user?.name || 'Unknown',
        answer: trimmed,
        autoVerified: true,
        status: 'pending',
        createdAt: Date.now(),
        decidedAt: null,
        decidedBy: null
      };

      addClaim(claim);
      setClaims(getClaims());
      setActiveClaim((prev) => (prev ? { ...prev, submitted: true } : null));
      setClaimResult({
        type: 'success',
        message:
          'Your answer matches the private detail. The claim has been submitted to the admin for final approval.'
      });
    } else {
      await updateItem(lost.id, { status: 'match-found' }).catch(() => {});
      await updateItem(found.id, { status: 'match-found' }).catch(() => {});
      setItems(getLocalItems());
      setActiveClaim((prev) => (prev ? { ...prev, submitted: true } : null));
      setClaimResult({
        type: 'error',
        message: result.message
      });
    }
  };

  const handleMarkMatchReturned = async (lost) => {
    if (!lost || lost.status !== 'verified') return;

    await updateItem(lost.id, { status: 'returned' }).catch(() => {});
    if (lost.matchedWithId) {
      const other = items.find((i) => String(i.id) === String(lost.matchedWithId));
      if (other && other.status !== 'returned') {
        await updateItem(other.id, { status: 'returned' }).catch(() => {});
      }
    }
    setItems(getLocalItems());
    setMatchAlert({
      type: 'success',
      message: 'Item marked as returned! The reports are now resolved.'
    });
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <section className="page-head">
          <div className="page-icon" aria-hidden="true">
            <TargetIcon />
          </div>

          <h1>Smart Match Suggestions</h1>
          <p>
            Every lost item is compared with every found item. Pairs are scored out of 10 and the best matches are shown first.
          </p>
        </section>

        {matchAlert && (
          <div id="matchAlert" className={`alert alert-${matchAlert.type}`} role="alert">
            {matchAlert.message}
          </div>
        )}

        <div className="filter-row" style={{ justifyContent: 'center', marginBottom: 20 }}>
          <span className="filter-label">Show matches for:</span>
          <select
            id="lostFilter"
            className="filter-select"
            aria-label="Choose a lost item"
            value={selectedLostId}
            onChange={(e) => setSelectedLostId(e.target.value)}
          >
            <option value="">All lost items</option>
            {lostItems.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.itemName}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <Loading message="Calculating match suggestions..." />
        ) : lostItems.length === 0 || foundItems.length === 0 ? (
          <div id="matchEmpty" className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              <TargetIcon />
            </div>
            <h3>Not enough reports yet</h3>
            <p>
              Matches need at least one LOST item and one FOUND item. Post both from the dashboard to see suggestions here.
            </p>
          </div>
        ) : (
          <>
            <p id="matchCount" className="result-count" style={{ textAlign: 'center' }}>
              {pairs.length === 1 ? '1 match found' : `${pairs.length} matches found`}
            </p>

            {pairs.length === 0 ? (
              <div id="matchEmpty" className="empty-state">
                <div className="empty-icon" aria-hidden="true">
                  <TargetIcon />
                </div>
                <h3>No matches found</h3>
                <p>
                  No lost and found item pair scored above 0. Try posting items with more details (category, colour, campus zone and description).
                </p>
              </div>
            ) : (
              <div id="matchList" className="match-list">
                {pairs.map((pair) => {
                  const { lost, found, score, max, reasons } = pair;
                  const strength = matchStrength(score);
                  const pct = Math.round((score / max) * 100);

                  const iOwnLost = Boolean(
                    user &&
                      lost.postedBy &&
                      (String(lost.postedBy.id) === String(user.id) ||
                        (user.email && lost.postedBy.email === user.email))
                  );

                  const foundHasPendingClaim = claims.some(
                    (c) => c.status === 'pending' && String(c.foundItemId) === String(found.id)
                  );

                  const canClaim =
                    iOwnLost &&
                    !foundHasPendingClaim &&
                    ['open', 'match-found', 'claim-requested'].includes(found.status || 'open') &&
                    lost.status !== 'verified' &&
                    lost.status !== 'returned';

                  const canReturn =
                    iOwnLost && lost.status === 'verified' && found.status === 'verified';

                  return (
                    <article key={`${lost.id}-${found.id}`} className="match-card">
                      <div className="match-card-top">
                        <div className="match-items">
                          <ItemPill item={lost} type="lost" />
                          <div className="match-arrow" aria-hidden="true">
                            <ArrowLRIcon />
                          </div>
                          <ItemPill item={found} type="found" />
                        </div>

                        <div className="match-score-box">
                          <div className="match-score">
                            <span className="match-num">
                              {score}
                              <small>/10</small>
                            </span>
                            <span className="match-label">match score</span>
                          </div>

                          <span className={`match-strength ${strength.className}`}>
                            {strength.label}
                          </span>
                        </div>
                      </div>

                      <div className="match-why">
                        <h4 className="match-why-title">Why this is a match?</h4>

                        <div className="reason-chips">
                          {reasons.map((reason) => (
                            <span key={reason} className="reason-chip">
                              <CheckIcon /> {reason}
                            </span>
                          ))}
                        </div>

                        <div className="score-bar" aria-hidden="true">
                          <span className="score-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      {(canClaim || canReturn || (iOwnLost && (foundHasPendingClaim || isResolved(found)))) && (
                        <div className="match-actions">
                          {canClaim ? (
                            <button
                              type="button"
                              className="btn btn-small"
                              onClick={() => openClaimModal(lost, found)}
                            >
                              <LockIcon /> Claim this item
                            </button>
                          ) : canReturn ? (
                            <button
                              type="button"
                              className="btn btn-small btn-success"
                              onClick={() => handleMarkMatchReturned(lost)}
                            >
                              <CheckCircleIcon /> Mark as Returned
                            </button>
                          ) : iOwnLost && foundHasPendingClaim ? (
                            <span className="match-note">
                              <ClockIcon /> A claim on this found item is awaiting admin approval.
                            </span>
                          ) : (
                            <span className="match-note">
                              This found item has already been claimed by someone else.
                            </span>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        <section className="info-strip" role="note" style={{ marginTop: 24 }}>
          <span className="info-strip-icon" aria-hidden="true">
            <InfoIcon />
          </span>

          <div>
            <strong>How the score works (out of 10)</strong>
            <p>
              Same category <strong>+3</strong> · Same colour <strong>+2</strong> · Same campus zone{' '}
              <strong>+2</strong> · Dates within 3 days <strong>+2</strong> · Shared description keyword{' '}
              <strong>+1</strong>
            </p>
            <p style={{ marginTop: 6 }}>
              Match strength: <strong>8–10</strong> Strong · <strong>5–7</strong> Possible ·{' '}
              <strong>1–4</strong> Weak
            </p>
            <p style={{ marginTop: 6 }}>
              Claiming: the owner of a lost item can claim a match and prove ownership by describing a private detail the finder recorded.
            </p>
          </div>
        </section>
      </main>

      {activeClaim && (
        <div
          id="claimModal"
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="claimTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeClaimModal();
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <h3 id="claimTitle">
                <LockIcon />
                Claim Verification
              </h3>

              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={closeClaimModal}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <p id="claimSub" className="modal-sub">
                Lost item &quot;{activeClaim.lost.itemName}&quot; is being claimed against found item &quot;
                {activeClaim.found.itemName}&quot;.
              </p>

              <div className="modal-question">
                <strong>Verification question</strong>
                <p>
                  Describe an identifying detail of this item — something only the true owner would know (for example, what was inside it or any marking on it).
                </p>
              </div>

              <div className="form-group">
                <textarea
                  id="claimAnswer"
                  className="claim-answer"
                  placeholder="e.g. There was a college ID inside the wallet…"
                  value={claimAnswer}
                  disabled={activeClaim.submitted && claimResult?.type === 'success'}
                  onChange={(e) => setClaimAnswer(e.target.value)}
                />
              </div>

              {claimResult && (
                <div id="claimResult" className={`alert alert-${claimResult.type}`} role="alert">
                  {claimResult.message}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={closeClaimModal}>
                {activeClaim.submitted && claimResult?.type === 'success' ? 'Close' : 'Cancel'}
              </button>

              <button
                type="button"
                className="btn"
                id="claimSubmitBtn"
                disabled={activeClaim.submitted && claimResult?.type === 'success'}
                onClick={handleSubmitClaim}
              >
                {activeClaim.submitted && claimResult?.type === 'success'
                  ? 'Claim Submitted'
                  : 'Submit Claim'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

