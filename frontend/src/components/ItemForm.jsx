import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, COLORS, LOCATIONS } from '../utils/constants';
import { LockIcon } from './Icons';

export default function ItemForm({ type, onTypeChange, onSubmit, submitting, error }) {
  const isLost = type === 'lost';
  const today = new Date().toISOString().split('T')[0];

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [verificationDetail, setVerificationDetail] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const trimmedName = itemName.trim();
    const trimmedDesc = description.trim();
    const trimmedImageUrl = imageUrl.trim();

    if (trimmedName === '') {
      setValidationError('Please enter the item name.');
      return;
    }
    if (trimmedName.length < 3) {
      setValidationError('Item name must contain at least 3 characters.');
      return;
    }
    if (category === '') {
      setValidationError('Please choose a category.');
      return;
    }
    if (color === '') {
      setValidationError('Please choose a color.');
      return;
    }
    if (location === '') {
      setValidationError('Please choose a campus zone / location.');
      return;
    }
    if (date === '') {
      setValidationError('Please choose the date.');
      return;
    }
    if (date > today) {
      setValidationError('Date cannot be in the future.');
      return;
    }
    if (trimmedImageUrl !== '' && !/^https?:\/\/.+/i.test(trimmedImageUrl)) {
      setValidationError('Image URL must start with http:// or https://.');
      return;
    }
    if (trimmedDesc === '') {
      setValidationError('Please enter a description.');
      return;
    }
    if (trimmedDesc.length < 10) {
      setValidationError('Please provide a more detailed description (at least 10 characters).');
      return;
    }

    await onSubmit({
      type,
      itemName: trimmedName,
      title: trimmedName,
      category,
      color,
      location,
      date,
      imageUrl: trimmedImageUrl,
      description: trimmedDesc,
      verificationDetail: isLost ? '' : verificationDetail.trim()
    });
  };

  const alertMessage = validationError || error;

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      {alertMessage && (
        <div className="alert alert-error" role="alert">
          {alertMessage}
        </div>
      )}

      {onTypeChange && (
        <div className="form-group">
          <label>Report type *</label>
          <div className="type-switch" role="group" aria-label="Report type">
            <button
              type="button"
              className={`chip${isLost ? ' active' : ''}`}
              aria-pressed={isLost}
              onClick={() => onTypeChange('lost')}
            >
              Lost Item
            </button>
            <button
              type="button"
              className={`chip${!isLost ? ' active' : ''}`}
              aria-pressed={!isLost}
              onClick={() => onTypeChange('found')}
            >
              Found Item
            </button>
          </div>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="itemName">Item name *</label>
        <input
          type="text"
          id="itemName"
          placeholder="e.g. Black laptop backpack"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          required
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="category">Category *</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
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
          <label htmlFor="color">Color *</label>
          <select
            id="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            required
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
          <label htmlFor="location">Campus zone / location *</label>
          <select
            id="location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          >
            <option value="">Select a campus zone / location</option>
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="date">{isLost ? 'Date lost *' : 'Date found *'}</label>
          <input
            type="date"
            id="date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="imageUrl">Image URL (optional)</label>
        <input
          type="url"
          id="imageUrl"
          placeholder="https://example.com/item-photo.jpg"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="description">Description *</label>
        <textarea
          id="description"
          placeholder="Describe the item and anything that helps identify it…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>

      {!isLost && (
        <div className="form-group">
          <label htmlFor="verificationDetail">
            Private verification detail (recommended)
          </label>
          <textarea
            id="verificationDetail"
            placeholder="e.g. One college ID was inside the wallet."
            value={verificationDetail}
            onChange={(e) => setVerificationDetail(e.target.value)}
          />
          <p className="field-hint">
            <LockIcon />
            This is stored privately and never shown publicly. When someone claims the item, they must describe this detail to prove it is theirs.
          </p>
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting
            ? 'Saving report...'
            : isLost
              ? 'Post Lost Item'
              : 'Post Found Item'}
        </button>

        <Link className="btn btn-outline" to="/dashboard.html">
          Cancel
        </Link>
      </div>

      <p className="form-hint">
        * Required fields. Your name will be attached to this report.
      </p>
    </form>
  );
}

