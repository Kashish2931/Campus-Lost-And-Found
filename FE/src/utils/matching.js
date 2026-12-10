import { STATUS_LABELS } from './constants';

export function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
}

export function isResolved(item) {
  return item?.status === 'verified' || item?.status === 'returned';
}

export function statusLabel(item) {
  return STATUS_LABELS[item?.status || 'open'] || item?.status || 'Open';
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  let dateStr = String(dateString);
  if (dateStr.includes('T')) {
    dateStr = dateStr.split('T')[0];
  }
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(dateString);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function formatTimestamp(timestamp) {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return `${formatDate(date.toISOString().slice(0, 10))} (${timeAgo(timestamp)})`;
}

export function timeAgo(timestamp) {
  if (!timestamp) return '—';
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function daysBetween(dateA, dateB) {
  const aStr = String(dateA || '').split('T')[0];
  const bStr = String(dateB || '').split('T')[0];
  const a = new Date(`${aStr}T00:00:00`);
  const b = new Date(`${bStr}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return Infinity;
  return Math.abs((a - b) / (1000 * 60 * 60 * 24));
}

const STOP_WORDS = [
  'the', 'and', 'for', 'with', 'was', 'my', 'its', 'it', 'in', 'on', 'at',
  'to', 'a', 'of', 'is', 'are', 'this', 'that', 'i', 'have', 'has', 'had',
  'found', 'lost', 'item', 'there', 'be', 'by', 'an', 'as'
];

export function textToWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.includes(word));
}

export function sharedWords(textA, textB) {
  const wordsA = new Set(textToWords(textA));
  const wordsB = textToWords(textB);
  return wordsB.filter((word) => wordsA.has(word));
}

export function hasSharedKeyword(descriptionA, descriptionB) {
  return sharedWords(descriptionA, descriptionB).length > 0;
}

/**
 * Score one LOST item against one FOUND item (max 10).
 *   Same category            = +3
 *   Same colour              = +2
 *   Same campus zone         = +2
 *   Dates within 3 days      = +2
 *   Shared description word  = +1
 */
export function getMatchScore(lostItem, foundItem) {
  let score = 0;
  const reasons = [];

  if (lostItem.category && lostItem.category === foundItem.category) {
    score += 3;
    reasons.push('Same category +3');
  }

  if (lostItem.color && lostItem.color === foundItem.color) {
    score += 2;
    reasons.push('Same colour +2');
  }

  if (lostItem.location && lostItem.location === foundItem.location) {
    score += 2;
    reasons.push('Same campus zone +2');
  }

  if (daysBetween(lostItem.date, foundItem.date) <= 3) {
    score += 2;
    reasons.push('Dates within 3 days +2');
  }

  if (hasSharedKeyword(lostItem.description, foundItem.description)) {
    score += 1;
    reasons.push('Shared description keyword +1');
  }

  return { score, max: 10, reasons };
}

export function matchStrength(score) {
  if (score >= 8) return { label: 'Strong Match', className: 'strength-strong' };
  if (score >= 5) return { label: 'Possible Match', className: 'strength-possible' };
  return { label: 'Weak Match', className: 'strength-weak' };
}

export function verifyClaim(foundItem, claimantAnswer) {
  const detail = String(foundItem?.verificationDetail || '').trim();
  const answer = String(claimantAnswer || '').trim();

  if (detail === '') {
    return {
      ok: true,
      message: 'The finder did not record a private detail, so the claim was accepted.'
    };
  }
  if (answer === '') {
    return {
      ok: false,
      message: 'Please describe an identifying detail first.'
    };
  }

  const shared = sharedWords(detail, answer);
  if (shared.length > 0) {
    return {
      ok: true,
      message: 'Verified! Your answer matches the private detail the finder recorded.'
    };
  }

  return {
    ok: false,
    message: 'Verification failed. Your answer did not match the private detail the finder recorded.'
  };
}

export function getCreatedTime(item) {
  const value = item?.createdAt || item?.date;
  if (!value) return 0;
  if (typeof value === 'number') return value;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

