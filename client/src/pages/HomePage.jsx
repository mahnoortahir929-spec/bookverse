import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ArrowDown, ArrowRight, BookOpen } from 'lucide-react';
import CurvedBookshelf3D from '../components/CurvedBookshelf3D.jsx';
import BookCover from '../components/BookCover.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function HomePage({ onSelectBook }) {
  const { user, categories } = useAuth();
  const [selectedShelfSlug, setSelectedShelfSlug] = useState('featured');
  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [continueList, setContinueList] = useState([]);

  const shelfOptions = [
    { slug: 'featured', name: 'Featured Collection', accent_color: '#967247' },
    { slug: 'full-readable', name: 'Full Readable (101)', accent_color: '#365032' },
    ...categories
  ];
  const isSpecialShelf = selectedShelfSlug === 'featured' || selectedShelfSlug === 'full-readable';
  const activeShelfIdx = Math.max(0, shelfOptions.findIndex((s) => s.slug === selectedShelfSlug));
  const activeShelf = shelfOptions[activeShelfIdx] || shelfOptions[0];

  const loadShelf = useCallback(async (slug, pageNum = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const params =
        slug === 'featured'
          ? { featured: 'true', sort: 'featured', page: pageNum, limit: 40 }
          : slug === 'full-readable'
            ? { availability: 'full_public_domain', featured: 'true', sort: 'featured', page: pageNum, limit: 40 }
            : { category: slug, sort: 'featured', page: pageNum, limit: 40 };
      const data = await api.getBooks(params);
      setBooks((prev) => (append ? [...prev, ...(data.books || [])] : data.books || []));
      setTotalCount(data.total || 0);
      setPage(pageNum);
      if (!append) {
        const startIdx = (data.books || []).length >= 7 ? 3 : Math.floor((data.books || []).length / 2);
        setActiveIndex(startIdx);
      }
    } catch {
      if (!append) setBooks([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    loadShelf(selectedShelfSlug, 1, false);
  }, [selectedShelfSlug, loadShelf]);

  useEffect(() => {
    if (!user) {
      setContinueList([]);
      return;
    }
    api
      .getProgress()
      .then((d) => setContinueList((d.progress || []).slice(0, 4)))
      .catch(() => setContinueList([]));
  }, [user]);

  const handleRequestMore = useCallback(() => {
    if (loadingMore || books.length >= totalCount) return;
    loadShelf(selectedShelfSlug, page + 1, true);
  }, [loadingMore, books.length, totalCount, selectedShelfSlug, page, loadShelf]);

  const switchShelfVertical = useCallback(
    (delta) => {
      if (shelfOptions.length <= 1) return;
      const next = (activeShelfIdx + delta + shelfOptions.length) % shelfOptions.length;
      setSelectedShelfSlug(shelfOptions[next].slug);
    },
    [shelfOptions, activeShelfIdx]
  );

  return (
    <div>
      {/* Minimal Editorial Hero + Curved 3D Bookshelf */}
      <section style={{ paddingTop: '1.15rem', paddingBottom: '1rem', position: 'relative' }}>
        <div className="bv-container" style={{ textAlign: 'center', marginBottom: '0.35rem' }}>
          <span className="eyebrow">
            {selectedShelfSlug === 'featured'
              ? 'Archival Digital Library · 1,000 Volumes · 10 Collections'
              : selectedShelfSlug === 'full-readable'
                ? `${totalCount || 101} Complete Full-Text Books Ready to Read Inside BookVerse`
                : `Room ${String(activeShelfIdx - 1).padStart(2, '0')} · ${activeShelf.book_count || 100} Curated Volumes`}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.35rem', fontSize: 'clamp(2.05rem, 3.8vw, 3.1rem)' }}>
            {selectedShelfSlug === 'featured'
              ? 'A Quiet Sanctuary for Readers'
              : selectedShelfSlug === 'full-readable'
                ? 'Full Readable Editions'
                : activeShelf.name}
          </h1>
          <p className="page-subtitle" style={{ maxWidth: 640, margin: '0.35rem auto 0', fontSize: '0.9rem' }}>
            {selectedShelfSlug === 'featured'
              ? 'Glide along our curved three-dimensional bookshelf. World-famous bestsellers and complete public-domain classics across ten rooms.'
              : selectedShelfSlug === 'full-readable'
                ? 'Read every chapter of 101 complete public-domain novels directly inside BookVerse — click Read Now on any volume.'
                : activeShelf.description}
          </p>

          {/* Horizontal Category Shelf Selector + Vertical Shelf Switch */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.55rem',
              marginTop: '0.85rem',
              maxWidth: '100%'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                title="Previous shelf (↑)"
                aria-label="Previous category shelf"
                onClick={() => switchShelfVertical(-1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                title="Next shelf (↓)"
                aria-label="Next category shelf"
                onClick={() => switchShelfVertical(1)}
              >
                <ArrowDown size={14} />
              </button>
            </div>

            <div className="pill-strip" style={{ justifyContent: 'flex-start' }}>
              {shelfOptions.map((opt) => (
                <button
                  key={opt.slug}
                  type="button"
                  className={`shelf-pill ${selectedShelfSlug === opt.slug ? 'active' : ''}`}
                  onClick={() => setSelectedShelfSlug(opt.slug)}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      backgroundColor: selectedShelfSlug === opt.slug ? '#f6ead6' : opt.accent_color
                    }}
                  />
                  {opt.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <CurvedBookshelf3D
          books={books}
          totalCount={totalCount}
          activeIndex={activeIndex}
          onChangeIndex={setActiveIndex}
          onSelectBook={onSelectBook}
          onRequestMore={handleRequestMore}
          loadingMore={loadingMore}
          loading={loading}
          onVerticalPrev={() => switchShelfVertical(-1)}
          onVerticalNext={() => switchShelfVertical(1)}
          showCategoryBadge={isSpecialShelf}
        />

        {!isSpecialShelf && (
          <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
            <Link to={`/category/${selectedShelfSlug}`} className="btn btn-outline btn-sm">
              Enter dedicated {activeShelf.name} room <ArrowRight size={13} />
            </Link>
          </div>
        )}
      </section>

      {/* Subtle Continue Reading Strip for Signed-In Readers */}
      {continueList.length > 0 && (
        <section className="bv-container" style={{ paddingTop: '2.5rem', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1.1rem', borderBottom: '1px solid var(--border-hairline)', paddingBottom: '0.65rem' }}>
            <div>
              <span className="eyebrow">Welcome back, {user.name.split(' ')[0]}</span>
              <h2 className="serif" style={{ fontSize: '1.9rem', fontWeight: 500, margin: '0.15rem 0 0' }}>
                Continue Reading
              </h2>
            </div>
            <Link to="/library" className="btn btn-ghost btn-sm">
              Open My Library <ArrowRight size={13} />
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.25rem' }}>
            {continueList.map((item) => (
              <Link
                key={item.book_id}
                to={`/read/${item.book_id}?page=${item.current_page}`}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  alignItems: 'center',
                  padding: '0.9rem',
                  borderRadius: 14,
                  background: 'rgba(251, 249, 244, 0.8)',
                  border: '1px solid var(--border-hairline)',
                  transition: 'transform 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div style={{ width: 52, height: 78, flexShrink: 0 }}>
                  <BookCover book={item} size="M" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="serif" style={{ fontSize: '1.15rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', marginBottom: '0.5rem' }}>{item.author}</div>
                  <div style={{ height: 3, borderRadius: 999, background: 'var(--bg-warm)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, item.progress_percent)}%`, height: '100%', background: 'var(--accent-bronze)' }} />
                  </div>
                  <div style={{ fontSize: '0.69rem', color: 'var(--ink-muted)', marginTop: '0.32rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Page {item.current_page} of {item.total_pages}</span>
                    <span>{Math.round(item.progress_percent)}%</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Refined Editorial Directory: Ten Rooms of BookVerse */}
      <section className="bv-container" style={{ paddingTop: '3.5rem', paddingBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.8rem',
            borderBottom: '1px solid var(--border-hairline)',
            paddingBottom: '1rem'
          }}
        >
          <div>
            <span className="eyebrow">The Complete Archive</span>
            <h2 className="serif" style={{ fontSize: 'clamp(1.9rem, 3vw, 2.5rem)', fontWeight: 500, margin: '0.2rem 0 0' }}>
              Ten Curated Reading Rooms
            </h2>
          </div>
          <Link to="/books" className="btn btn-outline">
            <BookOpen size={15} /> Explore All 1,000 Books
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {categories.map((cat, idx) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              style={{
                display: 'grid',
                gridTemplateColumns: '48px minmax(180px, 260px) 1fr auto',
                alignItems: 'center',
                gap: '1.25rem',
                padding: '1.15rem 0.75rem',
                borderBottom: '1px solid var(--border-hairline)',
                transition: 'background-color 0.2s ease, padding-left 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(237, 230, 217, 0.35)';
                e.currentTarget.style.paddingLeft = '1.2rem';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.paddingLeft = '0.75rem';
              }}
            >
              <span style={{ fontSize: '0.78rem', color: 'var(--accent-bronze)', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="serif" style={{ fontSize: '1.65rem', fontWeight: 500, color: 'var(--ink-primary)' }}>
                {cat.name}
              </span>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {cat.description}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.78rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{cat.book_count} books</span>
                <ArrowRight size={15} color="var(--accent-bronze)" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
