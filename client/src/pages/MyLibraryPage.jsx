import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trash2, Bookmark, Library, ArrowRight } from 'lucide-react';
import CurvedBookshelf3D from '../components/CurvedBookshelf3D.jsx';
import BookCover from '../components/BookCover.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function MyLibraryPage({ onSelectBook }) {
  const { user, openAuthModal, refreshLibraryIds, login } = useAuth();
  const [books, setBooks] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadLibrary = useCallback(async () => {
    if (!user) {
      setBooks([]);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getLibrary();
      const list = data.books || [];
      setBooks(list);
      setActiveIndex(list.length >= 5 ? 2 : Math.floor(list.length / 2));
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleRemove = async (bookId) => {
    await api.removeFromLibrary(bookId);
    await refreshLibraryIds();
    loadLibrary();
  };

  if (!user) {
    return (
      <div className="bv-container" style={{ paddingTop: '5rem', paddingBottom: '4rem', textAlign: 'center', maxWidth: 560 }}>
        <Library size={36} color="var(--accent-bronze)" strokeWidth={1.35} style={{ marginBottom: '1rem' }} />
        <h1 className="page-title" style={{ fontSize: '2.6rem' }}>My Personal Library</h1>
        <p className="page-subtitle" style={{ marginTop: '0.75rem' }}>
          Sign in to curate your private curved 3D bookshelf, track reading progress across devices, and keep all bookmarks in sync.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal('Sign in to access your personal library.')}>
            Sign In / Create Account
          </button>
          <button type="button" className="btn btn-outline" onClick={() => login('reader@bookverse.app', 'Reader123!')}>
            Try Demo Reader Account
          </button>
        </div>
      </div>
    );
  }

  const inProgress = books.filter((b) => b.current_page > 0);

  return (
    <div style={{ paddingTop: '2.2rem', paddingBottom: '3rem' }}>
      <div className="bv-container" style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <span className="eyebrow">Private Collection · {books.length} Saved {books.length === 1 ? 'Volume' : 'Volumes'}</span>
        <h1 className="page-title" style={{ marginTop: '0.45rem' }}>My Library</h1>
        <p className="page-subtitle" style={{ marginTop: '0.5rem' }}>
          Your saved favorites arranged on your personal curved 3D bookshelf.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', marginTop: '1rem' }}>
          <Link to="/bookmarks" className="btn btn-outline btn-sm">
            <Bookmark size={14} /> View Bookmarks
          </Link>
          <Link to="/books" className="btn btn-ghost btn-sm">
            Discover More Books <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {books.length === 0 && !loading ? (
        <div className="bv-container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <p className="serif" style={{ fontSize: '1.8rem', color: 'var(--ink-secondary)' }}>Your shelf is waiting for its first volume.</p>
          <Link to="/books" className="btn btn-primary">Browse 1,000 Books</Link>
        </div>
      ) : (
        <CurvedBookshelf3D
          books={books}
          totalCount={books.length}
          activeIndex={activeIndex}
          onChangeIndex={setActiveIndex}
          onSelectBook={onSelectBook}
          loading={loading}
        />
      )}

      {/* Reading Ledger & Progress */}
      {books.length > 0 && (
        <section className="bv-container" style={{ marginTop: '3rem' }}>
          <div style={{ borderBottom: '1px solid var(--border-hairline)', paddingBottom: '0.65rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 className="serif" style={{ fontSize: '2rem', fontWeight: 500, margin: 0 }}>
              Saved Volumes & Progress
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {inProgress.length} actively reading
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {books.map((book) => (
              <div
                key={book.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1.25rem',
                  padding: '1rem 0.5rem',
                  borderBottom: '1px solid var(--border-hairline)',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ width: 48, height: 72, flexShrink: 0, cursor: 'pointer' }} onClick={() => onSelectBook?.(book)}>
                  <BookCover book={book} size="M" />
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div className="serif" style={{ fontSize: '1.35rem', fontWeight: 500, cursor: 'pointer' }} onClick={() => onSelectBook?.(book)}>
                    {book.title}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                    {book.author} · <span style={{ color: book.category_color }}>{book.category_name}</span>
                  </div>
                  {book.current_page > 0 && (
                    <div style={{ marginTop: '0.45rem', maxWidth: 280 }}>
                      <div style={{ height: 3, borderRadius: 999, background: 'var(--bg-warm)', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, book.progress_percent || 0)}%`, height: '100%', background: 'var(--accent-bronze)' }} />
                      </div>
                      <span style={{ fontSize: '0.69rem', color: 'var(--ink-muted)' }}>
                        Page {book.current_page} of {book.total_pages} ({Math.round(book.progress_percent || 0)}%)
                      </span>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Link
                    to={book.current_page ? `/read/${book.id}?page=${book.current_page}` : `/read/${book.id}`}
                    className="btn btn-primary btn-sm"
                  >
                    <BookOpen size={13} /> {book.current_page ? 'Continue Reading' : 'Read'}
                  </Link>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 34, height: 34 }}
                    title="Remove from library"
                    onClick={() => handleRemove(book.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
