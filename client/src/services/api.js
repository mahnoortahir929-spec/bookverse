const TOKEN_KEY = 'bookverse_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Categories
  getCategories: () => request('/categories'),
  getCategory: (slug) => request(`/categories/${encodeURIComponent(slug)}`),

  // Books
  getBooks: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/books?${qs.toString()}`);
  },
  searchBooks: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/books/search?${qs.toString()}`);
  },
  getBook: (id) => request(`/books/${id}`),
  getBookContent: (id) => request(`/books/${id}/content`),

  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  updatePreferences: (prefs) => request('/auth/preferences', { method: 'PATCH', body: JSON.stringify(prefs) }),

  // Library
  getLibrary: () => request('/library'),
  addToLibrary: (bookId) => request(`/library/${bookId}`, { method: 'POST' }),
  removeFromLibrary: (bookId) => request(`/library/${bookId}`, { method: 'DELETE' }),

  // Reading Progress
  getProgress: () => request('/progress'),
  saveProgress: (bookId, payload) => request(`/progress/${bookId}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Bookmarks
  getBookmarks: (bookId) => request(`/bookmarks${bookId ? `?bookId=${bookId}` : ''}`),
  addBookmark: (payload) => request('/bookmarks', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBookmark: (id) => request(`/bookmarks/${id}`, { method: 'DELETE' }),
  deleteBookmarkByBookPage: (bookId, pageNumber) => request(`/bookmarks/by-book/${bookId}/${pageNumber}`, { method: 'DELETE' }),

  // Admin
  getAdminStats: () => request('/admin/stats'),
  uploadCover: (file) => {
    const fd = new FormData();
    fd.append('cover', file);
    return request('/admin/upload-cover', { method: 'POST', body: fd });
  },
  createBook: (payload) => request('/admin/books', { method: 'POST', body: JSON.stringify(payload) }),
  updateBook: (id, payload) => request(`/admin/books/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateBookContent: (id, payload) => request(`/admin/books/${id}/content`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBook: (id) => request(`/admin/books/${id}`, { method: 'DELETE' })
};

export function formatReadingTime(pageCount) {
  const pages = Number(pageCount) || 240;
  const totalMinutes = Math.max(15, Math.round(pages * 1.6));
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m read`;
  return mins === 0 ? `${hrs}h read` : `${hrs}h ${mins}m read`;
}

export function getAvailabilityMeta(availability) {
  switch (availability) {
    case 'full_public_domain':
      return { label: 'Full Public Domain', shortLabel: 'Full Text', className: 'badge badge-pd' };
    case 'open_library_lending':
      return { label: 'Open Library Lending', shortLabel: 'Lending', className: 'badge badge-lending' };
    default:
      return { label: 'Authorized Preview', shortLabel: 'Preview', className: 'badge badge-preview' };
  }
}

export function formatYear(year) {
  if (!year && year !== 0) return '';
  if (year < 0) return `${Math.abs(year)} BCE`;
  return String(year);
}
