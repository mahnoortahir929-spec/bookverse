import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Plus, Pencil, Trash2, Search, Upload, X, FileText } from 'lucide-react';
import BookCover from '../components/BookCover.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, getAvailabilityMeta } from '../services/api.js';

const EMPTY_FORM = {
  title: '',
  author: '',
  category_id: '',
  genre: '',
  cover_url: '',
  description: '',
  publication_year: '',
  language: 'English',
  page_count: 250,
  rating: '',
  reading_availability: 'authorized_preview',
  preview_text: '',
  external_read_url: '',
  is_featured: false
};

export default function AdminDashboardPage() {
  const { user, login, refreshCategories } = useAuth();
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Content editor modal
  const [contentBook, setContentBook] = useState(null);
  const [chaptersText, setChaptersText] = useState('');
  const [chapterTitle, setChapterTitle] = useState('Authorized Preview');
  const [contentSource, setContentSource] = useState('BookVerse Curated Edition');
  const [contentSaving, setContentSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2800);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [search]);

  const loadStats = useCallback(async () => {
    if (user?.role !== 'admin') return;
    try {
      const data = await api.getAdminStats();
      setStats(data);
    } catch {
      // ignore
    }
  }, [user]);

  const loadBooks = useCallback(async () => {
    if (user?.role !== 'admin') return;
    setLoading(true);
    try {
      const data = await api.getBooks({
        category: catFilter !== 'all' ? catFilter : undefined,
        search: debouncedSearch || undefined,
        sort: 'newest',
        page,
        limit: 20
      });
      setBooks(data.books || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [user, catFilter, debouncedSearch, page]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="bv-container" style={{ paddingTop: '5rem', maxWidth: 500, textAlign: 'center' }}>
        <Shield size={40} color="var(--accent-bronze)" strokeWidth={1.3} style={{ marginBottom: '1rem' }} />
        <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Admin Console</h1>
        <p className="page-subtitle" style={{ marginTop: '0.6rem' }}>
          Administrator authentication is required to manage the 1,000-book catalog, cover uploads, categories, and reading content.
        </p>
        <div style={{ marginTop: '1.5rem' }}>
          <button type="button" className="btn btn-primary" onClick={() => login('admin@bookverse.app', 'Admin123!')}>
            Sign In as Demo Admin
          </button>
        </div>
        <p style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.9rem' }}>
          Credentials: <code>admin@bookverse.app</code> / <code>Admin123!</code>
        </p>
      </div>
    );
  }

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: stats?.categories?.[0]?.id || 1
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditingId(book.id);
    setForm({
      title: book.title || '',
      author: book.author || '',
      category_id: book.category_id || '',
      genre: book.genre || '',
      cover_url: book.cover_url || '',
      description: book.description || '',
      publication_year: book.publication_year ?? '',
      language: book.language || 'English',
      page_count: book.page_count || 250,
      rating: book.rating ?? '',
      reading_availability: book.reading_availability || 'authorized_preview',
      preview_text: book.preview_text || '',
      external_read_url: book.external_read_url || '',
      is_featured: Boolean(book.is_featured)
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError('');
    try {
      const res = await api.uploadCover(file);
      setForm((prev) => ({ ...prev, cover_url: res.coverUrl }));
      showNotice('Cover image uploaded');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingId) {
        await api.updateBook(editingId, form);
        showNotice('Book updated successfully');
      } else {
        await api.createBook(form);
        showNotice('New book added to catalog');
      }
      setModalOpen(false);
      await Promise.all([loadBooks(), loadStats(), refreshCategories()]);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (book) => {
    if (!window.confirm(`Delete “${book.title}” from BookVerse? This cannot be undone.`)) return;
    try {
      await api.deleteBook(book.id);
      showNotice(`Deleted “${book.title}”`);
      await Promise.all([loadBooks(), loadStats(), refreshCategories()]);
    } catch (err) {
      showNotice(err.message);
    }
  };

  const openContentEditor = async (book) => {
    setContentBook(book);
    setChaptersText('Loading content…');
    try {
      const data = await api.getBookContent(book.id);
      const first = data.chapters?.[0] || { title: 'Section 1', content: '' };
      setChapterTitle(first.title || 'Section 1');
      setChaptersText((data.chapters || []).map((c) => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n'));
      setContentSource(data.source_attribution || 'BookVerse Curated Edition');
    } catch {
      setChaptersText(book.preview_text || book.description || '');
    }
  };

  const handleSaveContent = async (e) => {
    e.preventDefault();
    if (!contentBook) return;
    setContentSaving(true);
    try {
      const rawSections = chaptersText.split(/\n{2,}---\n{2,}/);
      const chapters = rawSections
        .map((block, idx) => {
          const trimmed = block.trim();
          const m = trimmed.match(/^##\s+(.+)\n+([\s\S]*)$/);
          if (m) return { title: m[1].trim(), content: m[2].trim() };
          return { title: idx === 0 ? chapterTitle : `Section ${idx + 1}`, content: trimmed };
        })
        .filter((c) => c.content.length > 0);

      await api.updateBookContent(contentBook.id, {
        source_attribution: contentSource,
        chapters
      });
      setContentBook(null);
      showNotice('Reading content saved');
    } catch (err) {
      showNotice(err.message);
    } finally {
      setContentSaving(false);
    }
  };

  return (
    <div className="bv-container" style={{ paddingTop: '2.2rem', paddingBottom: '4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.6rem' }}>
        <div>
          <span className="eyebrow">Curator Administration</span>
          <h1 className="page-title" style={{ marginTop: '0.35rem', fontSize: 'clamp(2rem, 3.6vw, 2.9rem)' }}>
            Admin Dashboard
          </h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add New Book
        </button>
      </div>

      {notice && (
        <div style={{ marginBottom: '1rem', padding: '0.65rem 1rem', borderRadius: 10, background: 'rgba(79,109,74,0.14)', color: '#2b4728', fontSize: '0.83rem', fontWeight: 500 }}>
          {notice}
        </div>
      )}

      {/* High-Level KPIs */}
      {stats && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.9rem', marginBottom: '1.5rem' }}>
            <div style={{ padding: '1.15rem 1.3rem', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.88)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-muted)' }}>Total Books</div>
              <div className="serif" style={{ fontSize: '2.25rem', fontWeight: 600 }}>{stats.totalBooks.toLocaleString()}</div>
            </div>
            <div style={{ padding: '1.15rem 1.3rem', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.88)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-muted)' }}>Public-Domain Full Text</div>
              <div className="serif" style={{ fontSize: '2.25rem', fontWeight: 600, color: '#365032' }}>{stats.publicDomainCount}</div>
            </div>
            <div style={{ padding: '1.15rem 1.3rem', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.88)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-muted)' }}>Open Library Lending</div>
              <div className="serif" style={{ fontSize: '2.25rem', fontWeight: 600, color: '#24455d' }}>{stats.lendingCount}</div>
            </div>
            <div style={{ padding: '1.15rem 1.3rem', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.88)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-muted)' }}>Authorized Previews</div>
              <div className="serif" style={{ fontSize: '2.25rem', fontWeight: 600, color: 'var(--accent-bronze)' }}>{stats.previewCount}</div>
            </div>
            <div style={{ padding: '1.15rem 1.3rem', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.88)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-muted)' }}>Registered Readers</div>
              <div className="serif" style={{ fontSize: '2.25rem', fontWeight: 600 }}>{stats.totalUsers}</div>
            </div>
          </div>

          {/* 10 Category Breakdown Pills */}
          <div style={{ padding: '1rem 1.2rem', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.72)', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--ink-muted)', marginBottom: '0.75rem' }}>
              Books by Category (Click to Filter)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '0.55rem' }}>
              <button
                type="button"
                className={`shelf-pill ${catFilter === 'all' ? 'active' : ''}`}
                style={{ justifyContent: 'space-between', borderRadius: 10, padding: '0.55rem 0.85rem' }}
                onClick={() => { setCatFilter('all'); setPage(1); }}
              >
                <span>All Categories</span>
                <strong>{stats.totalBooks}</strong>
              </button>
              {stats.categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className={`shelf-pill ${catFilter === c.slug ? 'active' : ''}`}
                  style={{ justifyContent: 'space-between', borderRadius: 10, padding: '0.55rem 0.85rem' }}
                  onClick={() => { setCatFilter(c.slug); setPage(1); }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: catFilter === c.slug ? '#fff' : c.accent_color }} />
                    {c.name}
                  </span>
                  <strong>{c.count}</strong>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Search Toolbar */}
      <div className="bv-toolbar" style={{ marginBottom: '1rem' }}>
        <div className="bv-input-icon-wrap">
          <Search size={15} />
          <input
            id="admin-search"
            name="search"
            aria-label="Filter catalog"
            type="text"
            className="bv-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter catalog by title, author, or genre…"
          />
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{total.toLocaleString()} entries</span>
      </div>

      {/* Catalog Management Table */}
      <div style={{ overflowX: 'auto', borderRadius: 14, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.88)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-hairline)', textAlign: 'left', color: 'var(--ink-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              <th style={{ padding: '0.85rem 1rem' }}>Book</th>
              <th style={{ padding: '0.85rem 0.75rem' }}>Category</th>
              <th style={{ padding: '0.85rem 0.75rem' }}>Year</th>
              <th style={{ padding: '0.85rem 0.75rem' }}>Availability</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>Loading catalog…</td></tr>
            ) : books.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>No books match this filter.</td></tr>
            ) : (
              books.map((b) => {
                const av = getAvailabilityMeta(b.reading_availability);
                return (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                    <td style={{ padding: '0.7rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: 34, height: 50, flexShrink: 0 }}>
                          <BookCover book={b} size="M" />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{b.title}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{b.author} · {b.genre}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', whiteSpace: 'nowrap' }}>{b.category_name}</td>
                    <td style={{ padding: '0.7rem 0.75rem', fontVariantNumeric: 'tabular-nums' }}>{b.publication_year ?? '—'}</td>
                    <td style={{ padding: '0.7rem 0.75rem' }}><span className={av.className}>{av.shortLabel}</span></td>
                    <td style={{ padding: '0.7rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openContentEditor(b)} title="Manage reading content">
                        <FileText size={14} /> Content
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(b)} title="Edit book">
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#7c2d2a' }} onClick={() => handleDelete(b)} title="Delete book">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '1.25rem' }}>
          <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Page {page} of {totalPages}</span>
          <button type="button" className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div className="bv-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="bv-modal-card" style={{ maxWidth: 680, padding: '2rem' }} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="icon-btn bv-modal-close" aria-label="Close modal" onClick={() => setModalOpen(false)}><X size={16} /></button>
            <h2 className="serif" style={{ fontSize: '1.9rem', margin: '0 0 1.25rem', fontWeight: 500 }}>
              {editingId ? 'Edit Book Metadata' : 'Add New Book'}
            </h2>

            <form onSubmit={handleSaveBook} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="admin-book-title" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Title *</label>
                <input id="admin-book-title" name="title" className="bv-input" style={{ width: '100%' }} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label htmlFor="admin-book-author" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Author *</label>
                <input id="admin-book-author" name="author" className="bv-input" style={{ width: '100%' }} required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
              </div>
              <div>
                <label htmlFor="admin-book-category" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Category *</label>
                <select id="admin-book-category" name="category_id" className="bv-select" style={{ width: '100%' }} required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}>
                  {(stats?.categories || []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="admin-book-genre" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Genre / Subgenre</label>
                <input id="admin-book-genre" name="genre" className="bv-input" style={{ width: '100%' }} value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} />
              </div>
              <div>
                <label htmlFor="admin-book-availability" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Reading Availability</label>
                <select id="admin-book-availability" name="reading_availability" className="bv-select" style={{ width: '100%' }} value={form.reading_availability} onChange={(e) => setForm({ ...form, reading_availability: e.target.value })}>
                  <option value="full_public_domain">Full Public Domain</option>
                  <option value="open_library_lending">Open Library Lending</option>
                  <option value="authorized_preview">Authorized Preview</option>
                </select>
              </div>
              <div>
                <label htmlFor="admin-book-year" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Publication Year</label>
                <input id="admin-book-year" name="publication_year" type="number" className="bv-input" style={{ width: '100%' }} value={form.publication_year} onChange={(e) => setForm({ ...form, publication_year: e.target.value })} />
              </div>
              <div>
                <label htmlFor="admin-book-pages" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Page Count</label>
                <input id="admin-book-pages" name="page_count" type="number" className="bv-input" style={{ width: '100%' }} value={form.page_count} onChange={(e) => setForm({ ...form, page_count: e.target.value })} />
              </div>
              <div>
                <label htmlFor="admin-book-language" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Language</label>
                <input id="admin-book-language" name="language" className="bv-input" style={{ width: '100%' }} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} />
              </div>
              <div>
                <label htmlFor="admin-book-rating" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Sourced Rating (0–5, optional)</label>
                <input id="admin-book-rating" name="rating" type="number" step="0.01" min="0" max="5" className="bv-input" style={{ width: '100%' }} value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} placeholder="Leave empty if unsourced" />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="admin-book-cover" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Cover Image URL or Upload *</label>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                  <input id="admin-book-cover" name="cover_url" className="bv-input" style={{ flex: 1 }} required value={form.cover_url} onChange={(e) => setForm({ ...form, cover_url: e.target.value })} placeholder="https://covers.openlibrary.org/..." />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload File'}
                    <input id="admin-book-cover-file" name="cover_file" type="file" accept="image/*" hidden onChange={handleCoverUpload} />
                  </label>
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="admin-book-description" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Description *</label>
                <textarea id="admin-book-description" name="description" rows={3} className="bv-textarea" style={{ width: '100%' }} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="admin-book-external" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>External Official Edition URL</label>
                <input id="admin-book-external" name="external_read_url" className="bv-input" style={{ width: '100%' }} value={form.external_read_url} onChange={(e) => setForm({ ...form, external_read_url: e.target.value })} placeholder="https://openlibrary.org/works/..." />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="is_featured" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
                <label htmlFor="is_featured" style={{ fontSize: '0.82rem' }}>Feature on the main homepage curved 3D bookshelf</label>
              </div>

              {formError && (
                <div style={{ gridColumn: '1 / -1', color: '#7c2d2a', fontSize: '0.8rem', background: 'rgba(124,45,42,0.08)', padding: '0.55rem 0.75rem', borderRadius: 8 }}>
                  {formError}
                </div>
              )}

              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Book'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reading Content Editor Modal */}
      {contentBook && (
        <div className="bv-modal-backdrop" onClick={() => setContentBook(null)}>
          <div className="bv-modal-card" style={{ maxWidth: 740, padding: '2rem' }} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="icon-btn bv-modal-close" aria-label="Close content editor" onClick={() => setContentBook(null)}><X size={16} /></button>
            <h2 className="serif" style={{ fontSize: '1.85rem', margin: '0 0 0.25rem', fontWeight: 500 }}>Manage Reading Content</h2>
            <p style={{ margin: '0 0 1.2rem', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              {contentBook.title} — separate multiple chapters with <code>---</code> on its own line, and start chapter headings with <code>## Title</code>.
            </p>
            <form onSubmit={handleSaveContent} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label htmlFor="admin-content-source" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Source Attribution</label>
                <input id="admin-content-source" name="source_attribution" className="bv-input" style={{ width: '100%' }} value={contentSource} onChange={(e) => setContentSource(e.target.value)} />
              </div>
              <div>
                <label htmlFor="admin-content-chapters" style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Chapters / Authorized Preview Text</label>
                <textarea id="admin-content-chapters" name="chapters" rows={14} className="bv-textarea" style={{ width: '100%', fontFamily: 'var(--font-reader)', fontSize: '0.95rem' }} value={chaptersText} onChange={(e) => setChaptersText(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setContentBook(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={contentSaving}>{contentSaving ? 'Saving…' : 'Save Content'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
