import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ItemCard from '../components/ItemCard';
import SearchBar from '../components/SearchBar';
import Loading from '../components/Loading';
import { CalendarIcon, CategoryIcon, CloseIcon, ColorIcon, PinIcon, SearchIcon } from '../components/Icons';
import { fetchItems, getLocalItems } from '../services/itemService';
import { formatDate, getCreatedTime, statusLabel } from '../utils/matching';

const INITIAL_FILTERS = {
  search: '',
  status: 'all',
  category: '',
  color: '',
  location: '',
  date: 'any'
};

function itemMatchesDate(item, filterValue) {
  if (!filterValue || filterValue === 'any' || !item.date) return true;

  const days = parseInt(filterValue, 10);
  if (!days || Number.isNaN(days)) return true;

  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));

  let dateStr = String(item.date);
  if (dateStr.includes('T')) {
    dateStr = dateStr.split('T')[0];
  }

  const itemDate = new Date(`${dateStr}T00:00:00`);
  return itemDate >= cutoff;
}

export default function BrowseItems() {
  const [items, setItems] = useState(() => getLocalItems());
  const [loading, setLoading] = useState(() => getLocalItems().length === 0);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    document.title = 'Browse — Campus Lost & Found';
  }, []);

  const loadItems = useCallback(async () => {
    try {
      setError('');
      const liveItems = await fetchItems();
      setItems(liveItems);
    } catch (err) {
      if (getLocalItems().length === 0) {
        setError(err.message || 'Unable to load reports from server.');
      }
      console.warn('Backend sync notice (offline or waking up):', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const filteredItems = useMemo(() => {
    const searchTerms = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);

    return items
      .filter((item) => {
        const itemName = item.itemName || item.title || '';
        const searchText = [
          itemName,
          item.category,
          item.color,
          item.location,
          item.description
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        const matchesSearch =
          searchTerms.length === 0 || searchTerms.every((term) => searchText.includes(term));

        const matchesStatus = filters.status === 'all' || item.type === filters.status;
        const matchesCategory = filters.category === '' || item.category === filters.category;
        const matchesColor = filters.color === '' || item.color === filters.color;
        const matchesLocation = filters.location === '' || item.location === filters.location;
        const matchesDate = itemMatchesDate(item, filters.date);

        return (
          matchesSearch &&
          matchesStatus &&
          matchesCategory &&
          matchesColor &&
          matchesLocation &&
          matchesDate
        );
      })
      .sort((a, b) => getCreatedTime(b) - getCreatedTime(a));
  }, [items, filters]);

  const countLabel = filteredItems.length === 1 ? 'report' : 'reports';

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <section className="page-head">
          <div className="page-icon" aria-hidden="true">
            <SearchIcon />
          </div>

          <h1>Find an item</h1>
          <p>Search and filter every lost &amp; found report on campus.</p>
        </section>

        <section className="panel">
          <SearchBar
            filters={filters}
            onFilterChange={handleFilterChange}
            onClearFilters={handleClearFilters}
          />

          {loading ? (
            <Loading message="Connecting to server and loading reports..." />
          ) : error ? (
            <div className="alert alert-error" role="alert">
              {error}{' '}
              <button type="button" className="btn-link-subtle" onClick={loadItems} style={{ marginLeft: 8 }}>
                Retry
              </button>
            </div>
          ) : (
            <>
              <p id="resultCount" className="result-count">
                {filteredItems.length} {countLabel} found
              </p>

              {filteredItems.length === 0 ? (
                <div id="emptyState" className="empty-state">
                  <div className="empty-icon" aria-hidden="true">
                    <SearchIcon />
                  </div>

                  <h3>{items.length === 0 ? 'No reports yet' : 'No items found'}</h3>

                  <p>
                    {items.length === 0
                      ? 'Nothing has been posted yet. Use "Post a Lost Item" or "Post a Found Item" to add the first report.'
                      : 'Try changing the search text or clearing some filters.'}
                  </p>
                </div>
              ) : (
                <div id="itemList" className="item-grid">
                  {filteredItems.map((item) => (
                    <ItemCard key={item.id} item={item} onViewDetails={setSelectedItem} />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {selectedItem && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="itemDetailTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedItem(null);
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <h3 id="itemDetailTitle">{selectedItem.itemName || selectedItem.title}</h3>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setSelectedItem(null)}
              >
                <CloseIcon />
              </button>
            </div>

            <div className="modal-body">
              <div className="item-card-top" style={{ marginBottom: 14 }}>
                <span className={`badge ${selectedItem.type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
                  {selectedItem.type === 'lost' ? 'LOST' : 'FOUND'}
                </span>
                <span className={`badge badge-status badge-status-${selectedItem.status || 'open'}`}>
                  {statusLabel(selectedItem)}
                </span>
                <span className="item-date">
                  <CalendarIcon /> {formatDate(selectedItem.date)}
                </span>
              </div>

              {selectedItem.imageUrl && (
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.itemName}
                  className="item-thumb"
                  style={{ height: 220 }}
                />
              )}

              <ul className="item-meta">
                <li>
                  <CategoryIcon /> Category: {selectedItem.category || '—'}
                </li>
                {selectedItem.color && (
                  <li>
                    <ColorIcon /> Color: {selectedItem.color}
                  </li>
                )}
                <li>
                  <PinIcon /> Location: {selectedItem.location || '—'}
                </li>
              </ul>

              <p className="item-desc">{selectedItem.description}</p>

              <p className="item-posted-by">
                Reported by {selectedItem.postedBy?.name || 'Campus Member'}
              </p>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSelectedItem(null)}
              >
                Close
              </button>
              <Link className="btn" to="/matches.html">
                Check Match Suggestions
              </Link>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

