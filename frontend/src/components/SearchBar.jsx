import { CATEGORIES, COLORS, LOCATIONS } from '../utils/constants';
import { CloseIcon, SearchIcon } from './Icons';

export default function SearchBar({ filters, onFilterChange, onClearFilters }) {
  const statusOptions = [
    { value: 'all', label: 'All' },
    { value: 'lost', label: 'Lost' },
    { value: 'found', label: 'Found' }
  ];

  return (
    <>
      <div className="search-wrap" role="search">
        <span className="search-icon" aria-hidden="true">
          <SearchIcon />
        </span>

        <input
          type="search"
          id="searchInput"
          placeholder="Search lost and found items..."
          aria-label="Search reports"
          value={filters.search}
          onChange={(e) => onFilterChange('search', e.target.value)}
        />
      </div>

      <div className="filter-row">
        <span className="filter-label">Status:</span>

        {statusOptions.map((opt) => {
          const isActive = filters.status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              className={`chip${isActive ? ' active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onFilterChange('status', opt.value)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="filter-row">
        <span className="filter-label">Filters:</span>

        <select
          id="filterCategory"
          className="filter-select"
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => onFilterChange('category', e.target.value)}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          id="filterColor"
          className="filter-select"
          aria-label="Filter by color"
          value={filters.color}
          onChange={(e) => onFilterChange('color', e.target.value)}
        >
          <option value="">All colors</option>
          {COLORS.map((col) => (
            <option key={col} value={col}>
              {col}
            </option>
          ))}
        </select>

        <select
          id="filterLocation"
          className="filter-select"
          aria-label="Filter by campus zone"
          value={filters.location}
          onChange={(e) => onFilterChange('location', e.target.value)}
        >
          <option value="">All locations</option>
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select
          id="filterDate"
          className="filter-select"
          aria-label="Filter by date"
          value={filters.date}
          onChange={(e) => onFilterChange('date', e.target.value)}
        >
          <option value="any">Any date</option>
          <option value="7">Last 7 days</option>
          <option value="14">Last 2 weeks</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>

        <button
          type="button"
          className="btn btn-small btn-outline"
          onClick={onClearFilters}
        >
          <CloseIcon />
          Clear filters
        </button>
      </div>
    </>
  );
}

