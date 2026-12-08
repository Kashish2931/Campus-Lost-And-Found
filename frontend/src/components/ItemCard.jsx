import { useState } from 'react';
import { CalendarIcon, CategoryIcon, ColorIcon, PinIcon } from './Icons';
import { formatDate, isResolved, statusLabel } from '../utils/matching';

export default function ItemCard({ item, onViewDetails }) {
  const [imgError, setImgError] = useState(false);
  const isLost = item.type === 'lost';
  const name = item.itemName || item.title || 'Untitled Item';
  const status = item.status || 'open';

  return (
    <article className={`item-card${isResolved(item) ? ' item-resolved' : ''}`}>
      <div className="item-card-top">
        <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
          {isLost ? 'LOST' : 'FOUND'}
        </span>

        {status !== 'open' && (
          <span className={`badge badge-status badge-status-${status}`}>
            {statusLabel(item)}
          </span>
        )}

        <span className="item-date">
          <CalendarIcon /> {formatDate(item.date)}
        </span>
      </div>

      {item.imageUrl && !imgError && (
        <img
          src={item.imageUrl}
          alt={name}
          className="item-thumb"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      )}

      <h3 className="item-name">{name}</h3>

      <ul className="item-meta">
        <li>
          <CategoryIcon /> {item.category || '—'}
        </li>
        {item.color && (
          <li>
            <ColorIcon /> {item.color}
          </li>
        )}
        <li>
          <PinIcon /> {item.location || '—'}
        </li>
      </ul>

      <p className="item-desc">{item.description || ''}</p>

      <div className="item-card-actions">
        <p className="item-posted-by">
          Reported by {item.postedBy?.name || 'Campus Member'}
        </p>

        {onViewDetails && (
          <button
            type="button"
            className="btn-link-subtle"
            onClick={() => onViewDetails(item)}
          >
            View details
          </button>
        )}
      </div>
    </article>
  );
}

