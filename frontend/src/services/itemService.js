import { apiRequest } from './api';
import { STORAGE_KEYS } from '../utils/constants';
import { isValidObjectId } from '../utils/matching';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getItemMetaMap() {
  return readJSON(STORAGE_KEYS.ITEM_META, {});
}

export function saveItemMeta(itemId, meta) {
  if (!itemId) return;
  const map = getItemMetaMap();
  map[String(itemId)] = { ...(map[String(itemId)] || {}), ...meta };
  writeJSON(STORAGE_KEYS.ITEM_META, map);
}

export function removeItemMeta(itemId) {
  if (!itemId) return;
  const map = getItemMetaMap();
  delete map[String(itemId)];
  writeJSON(STORAGE_KEYS.ITEM_META, map);
}

export function normalizeItem(raw, metaMap = getItemMetaMap()) {
  if (!raw) return null;
  const id = raw._id || raw.id;
  const meta = metaMap[String(id)] || {};
  const item = {
    ...raw,
    id,
    itemName: raw.itemName || raw.title || 'Untitled Item',
    title: raw.title || raw.itemName || 'Untitled Item',
    status: raw.status || meta.status || 'open',
    postedBy: raw.postedBy || meta.postedBy || null,
    verificationDetail: raw.verificationDetail || meta.verificationDetail || '',
    matchedWithId: raw.matchedWithId || meta.matchedWithId || null
  };

  if (item.date && typeof item.date === 'string' && item.date.includes('T')) {
    item.date = item.date.split('T')[0];
  }

  return item;
}

export function getLocalItems() {
  const items = readJSON(STORAGE_KEYS.ITEMS, []);
  const metaMap = getItemMetaMap();
  return Array.isArray(items) ? items.map((item) => normalizeItem(item, metaMap)) : [];
}

export function saveLocalItems(items) {
  writeJSON(STORAGE_KEYS.ITEMS, items);
}

export async function fetchItems(type) {
  const endpoint = type ? `/items?type=${encodeURIComponent(type)}` : '/items';
  const result = await apiRequest(endpoint, { method: 'GET' });
  const metaMap = getItemMetaMap();
  const items = Array.isArray(result.data)
    ? result.data.map((raw) => normalizeItem(raw, metaMap))
    : [];

  if (!type) {
    saveLocalItems(items);
  }
  return items;
}

export async function fetchItemById(id) {
  const result = await apiRequest(`/items/${encodeURIComponent(id)}`, { method: 'GET' });
  return normalizeItem(result.data);
}

export async function createItem(itemData) {
  const payload = {
    title: itemData.itemName || itemData.title,
    itemName: itemData.itemName || itemData.title,
    type: itemData.type,
    category: itemData.category,
    description: itemData.description,
    location: itemData.location,
    date: itemData.date,
    color: itemData.color || '',
    imageUrl: itemData.imageUrl || ''
  };

  const result = await apiRequest('/items', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  const createdId = result.data?._id || result.data?.id;
  if (createdId) {
    saveItemMeta(createdId, {
      postedBy: itemData.postedBy || null,
      verificationDetail: itemData.verificationDetail || ''
    });
  }

  const createdItem = normalizeItem({
    ...result.data,
    postedBy: itemData.postedBy || null,
    verificationDetail: itemData.verificationDetail || ''
  });

  const existing = getLocalItems();
  saveLocalItems([createdItem, ...existing.filter((i) => String(i.id) !== String(createdItem.id))]);

  return createdItem;
}

export async function updateItem(id, updateData) {
  const items = getLocalItems();
  const nextLocal = items.map((item) =>
    String(item.id) === String(id) ? normalizeItem({ ...item, ...updateData }) : item
  );
  saveLocalItems(nextLocal);

  if (updateData.matchedWithId !== undefined || updateData.status !== undefined) {
    saveItemMeta(id, {
      ...(updateData.matchedWithId !== undefined ? { matchedWithId: updateData.matchedWithId } : {}),
      ...(updateData.status !== undefined ? { status: updateData.status } : {})
    });
  }

  if (!isValidObjectId(String(id))) {
    return nextLocal.find((item) => String(item.id) === String(id)) || null;
  }

  const apiPayload = {};
  const allowedFields = [
    'title',
    'itemName',
    'type',
    'category',
    'description',
    'location',
    'date',
    'imageUrl',
    'color',
    'status'
  ];
  allowedFields.forEach((field) => {
    if (updateData[field] !== undefined) {
      apiPayload[field] = updateData[field];
    }
  });

  if (Object.keys(apiPayload).length === 0) {
    return nextLocal.find((item) => String(item.id) === String(id)) || null;
  }

  const result = await apiRequest(`/items/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(apiPayload)
  });

  const normalized = normalizeItem(result.data);
  saveLocalItems(
    getLocalItems().map((item) => (String(item.id) === String(id) ? normalized : item))
  );
  return normalized;
}

export async function deleteItem(id) {
  const remaining = getLocalItems().filter((item) => String(item.id) !== String(id));
  saveLocalItems(remaining);
  removeItemMeta(id);

  if (isValidObjectId(String(id))) {
    await apiRequest(`/items/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }
  return true;
}

/* ---------- Claims & Admin Local Catalog Helpers ---------- */

export function getClaims() {
  const claims = readJSON(STORAGE_KEYS.CLAIMS, []);
  return Array.isArray(claims) ? claims : [];
}

export function saveClaims(claims) {
  writeJSON(STORAGE_KEYS.CLAIMS, claims);
}

export function addClaim(claim) {
  const claims = getClaims();
  claims.push(claim);
  saveClaims(claims);
}

export function getActivityLog() {
  const log = readJSON(STORAGE_KEYS.ACTIVITY, []);
  return Array.isArray(log) ? log : [];
}

export function saveActivityLog(log) {
  writeJSON(STORAGE_KEYS.ACTIVITY, log);
}

export function addActivityLog(action, details) {
  const log = getActivityLog();
  log.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    action,
    details,
    timestamp: Date.now()
  });
  if (log.length > 50) log.length = 50;
  saveActivityLog(log);
}

export function getLocalUsers() {
  const users = readJSON(STORAGE_KEYS.USERS, []);
  return Array.isArray(users) ? users : [];
}

export function saveLocalUsers(users) {
  const sanitized = users.map((u) => {
    const copy = { ...u };
    delete copy.password;
    return copy;
  });
  writeJSON(STORAGE_KEYS.USERS, sanitized);
}

export function ensureLocalAdminCatalog(currentUser) {
  const users = getLocalUsers();
  let changed = false;

  users.forEach((u) => {
    if (!u.role) {
      u.role = 'user';
      changed = true;
    }
    if (u.active === undefined) {
      u.active = true;
      changed = true;
    }
    if (u.password !== undefined) {
      delete u.password;
      changed = true;
    }
  });

  if (currentUser && currentUser.id) {
    const existingIndex = users.findIndex((u) => String(u.id) === String(currentUser.id) || u.email === currentUser.email);
    if (existingIndex === -1) {
      users.push({
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        role: currentUser.role || 'user',
        active: currentUser.active !== false,
        createdAt: Date.now()
      });
      changed = true;
    }
  }

  if (changed) {
    saveLocalUsers(users);
  }
  return users;
}

