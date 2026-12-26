import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, BookOpen, ArrowRight } from 'lucide-react';
import BookCover from '../components/BookCover.jsx';
import { api, formatYear, getAvailabilityMeta } from '../services/api.js';

export default function SearchPage({ onSelectBook }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialCat = searchParams.get('category') || 'all';

  const [input, setInput] = useState(initialQ);
  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(initialCat);
  const [availability, setAvailability] = useState('all');
  const [page, setPage] = useState(1);

  const [results, setResults] = useState([]);
  const [facets, setFacets] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(input.trim());
      setPage(1);
      const next = {};
      if (input.trim()) next.q = input.trim();
      if (category !== 'all') next.category = category;
      setSearchParams(next, { replace: true });
    }, 220);
    return () => clearTimeout(t);
  }, [input, category, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .searchBooks({
        q: query,
        category: category !== 'all' ? category : undefined,
        availability: availability !== 'all' ? availability : undefined,
        page,
        limit: 24
      })
      .then((data) => {
        if (cancelled) return;
        setResults(data.books || []);
        setFacets(data.facets || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, category, availability, page]);

  return (
    <div className="bv-container" style={{ paddingTop: '2.4rem', paddingBottom: '4rem', maxWidth: 1080 }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <span className="eyebrow">Global Catalog Search</span>
        <h1 className="page-title" style={{ marginTop: '0.45rem' }}>Search 1,000 Volumes</h1>
        <p className="page-subtitle" style={{ marginTop: '0.5rem' }}>
          Find any book by title, author name, category, or subgenre.
        </p>
      </div>

      <div className="bv-toolbar" style={{ marginBottom: '1.25rem' }}>
        <div className="bv-input-icon-wrap">
          <Search size={16} />
          <input
            id="search-page-input"
            name="q"
            aria-label="Search 1,000 volumes"
            type="text"
            className="bv-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search e.g. Sherlock Holmes, Tolkien, Gothic Horror, Austen, Investing…"
            autoFocus
          />
        </div>
        <select id="search-page-availability" name="availability" aria-label="Filter by availability" className="bv-select" value={availability} onChange={(e) => { setAvailability(e.target.value); setPage(1); }}>
          <option value="all">All Availability</option>
          <option value="full_public_domain">Full Public Domain</option>
          <option value="open_library_lending">Open Library Lending</option>
          <option value="authorized_preview">Authorized Preview</option>
        </select>
      </div>

      {/* Category Facet Pills */}
      {facets.length > 0 && (
        <div className="pill-strip" style={{ marginBottom: '1.4rem' }}>
          <button type="button" className={`shelf-pill ${category === 'all' ? 'active' : ''}`} onClick={() => setCategory('all')}>
            All Categories
          </button>
          {facets.map((f) => (
            <button
              key={f.slug}
              type="button"
              className={`shelf-pill ${category === f.slug ? 'active' : ''}`}
              onClick={() => setCategory(f.slug)}
            >
              {f.name} ({f.count})
            </button>
          ))}
        </div>
      )}

      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: '0.85rem' }}>
        {loading ? 'Searching…' : `${total.toLocaleString()} matching ${total === 1 ? 'volume' : 'volumes'}${query ? ` for “${query}”` : ''}`}
      </div>

      {!loading && results.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3.5rem 1rem', border: '1px solid var(--border-hairline)', borderRadius: 16, background: 'rgba(251,249,244,0.75)' }}>
          <p className="serif" style={{ fontSize: '1.65rem', margin: 0 }}>No matching titles found.</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>Try a broader title, author surname, or category name.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {results.map((book) => {
            const av = getAvailabilityMeta(book.reading_availability);
            return (
              <div
                key={book.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1.2rem',
                  padding: '0.95rem 0.5rem',
                  borderBottom: '1px solid var(--border-hairline)',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ width: 50, height: 75, flexShrink: 0, cursor: 'pointer' }} onClick={() => onSelectBook?.(book)}>
                  <BookCover book={book} size="M" />
                </div>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div className="serif" style={{ fontSize: '1.4rem', fontWeight: 500, cursor: 'pointer', lineHeight: 1.15 }} onClick={() => onSelectBook?.(book)}>
                    {book.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                    by {book.author} {book.publication_year ? `· ${formatYear(book.publication_year)}` : ''}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                    <Link
                      to={`/category/${book.category_slug}`}
                      className="badge"
                      style={{ borderColor: book.category_color, color: book.category_color }}
                    >
                      {book.category_name}
                    </Link>
                    <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{book.genre}</span>
                    <span className={av.className}>{av.shortLabel}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => onSelectBook?.(book)}>
                    Details
                  </button>
                  <Link to={`/read/${book.id}`} className="btn btn-primary btn-sm">
                    <BookOpen size={13} /> {book.reading_availability === 'full_public_domain' ? 'Read Now' : 'Read Preview'}
                  </Link>
                  <Link to={`/category/${book.category_slug}`} className="btn btn-ghost btn-sm" title={`Open ${book.category_name} shelf`}>
                    Shelf <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', marginTop: '2rem' }}>
          <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            Page {page} of {totalPages}
          </span>
          <button type="button" className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
