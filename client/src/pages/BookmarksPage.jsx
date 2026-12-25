import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookOpen, Trash2 } from 'lucide-react';
import BookCover from '../components/BookCover.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function BookmarksPage() {
  const { user, openAuthModal, login } = useAuth();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setBookmarks([]);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getBookmarks();
      setBookmarks(data.bookmarks || []);
    } catch {
      setBookmarks([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRemove = async (id) => {
    await api.deleteBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  if (!user) {
    return (
      <div className="bv-container" style={{ paddingTop: '5rem', textAlign: 'center', maxWidth: 540 }}>
        <Bookmark size={36} color="var(--accent-bronze)" strokeWidth={1.35} style={{ marginBottom: '1rem' }} />
        <h1 className="page-title" style={{ fontSize: '2.6rem' }}>Page Bookmarks</h1>
        <p className="page-subtitle" style={{ marginTop: '0.7rem' }}>
          Sign in to save exact pages, notes, and passages across all 1,000 volumes in BookVerse.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal('Sign in to view your bookmarks.')}>
            Sign In
          </button>
          <button type="button" className="btn btn-outline" onClick={() => login('reader@bookverse.app', 'Reader123!')}>
            Try Demo Reader
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bv-container" style={{ paddingTop: '2.4rem', paddingBottom: '4rem', maxWidth: 960 }}>
      <div style={{ textAlign: 'center', marginBottom: '2.2rem' }}>
        <span className="eyebrow">Marked Passages · {bookmarks.length} Saved</span>
        <h1 className="page-title" style={{ marginTop: '0.45rem' }}>Bookmarks</h1>
        <p className="page-subtitle" style={{ marginTop: '0.5rem' }}>
          Return instantaneously to the exact page you marked.
        </p>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>Loading bookmarks…</p>
      ) : bookmarks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3.5rem 1rem', borderRadius: 16, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.7)' }}>
          <p className="serif" style={{ fontSize: '1.7rem', margin: '0 0 0.75rem' }}>No page bookmarks saved yet.</p>
          <Link to="/books" className="btn btn-primary">Explore Books</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {bookmarks.map((bm) => (
            <div
              key={bm.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem',
                padding: '1rem 1.25rem',
                borderRadius: 14,
                border: '1px solid var(--border-hairline)',
                background: 'rgba(251, 249, 244, 0.82)',
                flexWrap: 'wrap'
              }}
            >
              <div style={{ width: 48, height: 72, flexShrink: 0 }}>
                <BookCover book={bm} size="M" />
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-preview" style={{ fontSize: '0.64rem' }}>Page {bm.page_number}</span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: bm.category_color }}>
                    {bm.category_name}
                  </span>
                </div>
                <div className="serif" style={{ fontSize: '1.38rem', fontWeight: 500, marginTop: '0.2rem' }}>{bm.title}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>by {bm.author}</div>
                {bm.note && (
                  <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                    “{bm.note}”
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to={`/read/${bm.book_id}?page=${bm.page_number}`} className="btn btn-primary btn-sm">
                  <BookOpen size={13} /> Open p. {bm.page_number}
                </Link>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 34, height: 34 }}
                  onClick={() => handleRemove(bm.id)}
                  title="Remove bookmark"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
