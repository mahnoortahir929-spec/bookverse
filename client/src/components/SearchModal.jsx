import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, BookOpen } from 'lucide-react';
import { api, getAvailabilityMeta } from '../services/api.js';
import BookCover from './BookCover.jsx';

export default function SearchModal({ open, onClose, onSelectBook }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.searchBooks({ q: query.trim(), limit: 10 });
        setResults(data.books || []);
        setTotal(data.total || 0);
      } catch {
        setResults([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onClose?.();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="bv-modal-backdrop" onClick={onClose} style={{ alignItems: 'flex-start', paddingTop: 'min(10vh, 72px)' }}>
      <div
        className="bv-modal-card"
        style={{ maxWidth: 680, overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-hairline)'
          }}
        >
          <Search size={19} color="var(--accent-bronze)" />
          <input
            ref={inputRef}
            id="global-search-modal-input"
            name="search"
            aria-label="Search 1,000 books"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 1,000 books by title, author, category, or genre…"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '0.98rem',
              color: 'var(--ink-primary)'
            }}
          />
          {query && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuery('')}>
              Clear
            </button>
          )}
          <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} onClick={onClose} aria-label="Close search">
            <X size={16} />
          </button>
        </form>

        <div style={{ maxHeight: '58vh', overflowY: 'auto', padding: '0.6rem' }}>
          {loading ? (
            <p style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
              Searching the stacks…
            </p>
          ) : results.length === 0 ? (
            <p style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
              No books found for “{query}”. Try another title, author, category, or genre.
            </p>
          ) : (
            results.map((book) => {
              const av = getAvailabilityMeta(book.reading_availability);
              return (
                <div
                  key={book.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    padding: '0.65rem 0.75rem',
                    borderRadius: 12,
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-warm)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  onClick={() => {
                    onClose?.();
                    onSelectBook?.(book);
                  }}
                >
                  <div style={{ width: 42, height: 62, flexShrink: 0 }}>
                    <BookCover book={book} size="M" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="serif" style={{ fontSize: '1.15rem', fontWeight: 600, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {book.title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                      {book.author}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.28rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: book.category_color }}>
                        {book.category_name}
                      </span>
                      <span style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>· {book.genre}</span>
                      <span className={av.className} style={{ padding: '0.12rem 0.45rem', fontSize: '0.58rem' }}>{av.shortLabel}</span>
                    </div>
                  </div>
                  <Link
                    to={`/read/${book.id}`}
                    className="btn btn-outline btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose?.();
                    }}
                  >
                    <BookOpen size={12} /> {book.reading_availability === 'full_public_domain' ? 'Read Now' : 'Read Preview'}
                  </Link>
                </div>
              );
            })
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.75rem 1.25rem',
            borderTop: '1px solid var(--border-hairline)',
            background: 'rgba(237, 230, 217, 0.35)',
            fontSize: '0.78rem',
            color: 'var(--ink-muted)'
          }}
        >
          <span>{total.toLocaleString()} matching {total === 1 ? 'volume' : 'volumes'}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleSubmit}
          >
            View all results <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
