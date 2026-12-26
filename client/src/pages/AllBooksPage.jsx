import React, { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import CurvedBookshelf3D from '../components/CurvedBookshelf3D.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function AllBooksPage({ onSelectBook }) {
  const { categories } = useAuth();
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState('featured');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentBatchPage, setCurrentBatchPage] = useState(1);
  const [sectionStartOffset, setSectionStartOffset] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 200);
    return () => clearTimeout(t);
  }, [search]);

  const fetchBatch = useCallback(
    async (batchPage = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const data = await api.getBooks({
          category: category !== 'all' ? category : undefined,
          availability: availability !== 'all' ? availability : undefined,
          search: debouncedSearch || undefined,
          sort,
          page: batchPage,
          limit: 40
        });
        setBooks((prev) => (append ? [...prev, ...(data.books || [])] : data.books || []));
        setTotalCount(data.total || 0);
        setCurrentBatchPage(batchPage);
        if (!append) {
          const list = data.books || [];
          setSectionStartOffset((batchPage - 1) * 40);
          setActiveIndex(list.length >= 7 ? 3 : Math.floor(list.length / 2));
        }
      } catch {
        if (!append) setBooks([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [category, availability, debouncedSearch, sort]
  );

  useEffect(() => {
    fetchBatch(1, false);
  }, [fetchBatch]);

  const handleRequestMore = useCallback(() => {
    if (loadingMore || books.length >= totalCount) return;
    fetchBatch(currentBatchPage + 1, true);
  }, [loadingMore, books.length, totalCount, currentBatchPage, fetchBatch]);

  const totalPages = Math.max(1, Math.ceil(totalCount / 40));

  return (
    <div style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
      <div className="bv-container">
        <div style={{ textAlign: 'center', marginBottom: '1.3rem' }}>
          <span className="eyebrow">The Complete Collection · {totalCount.toLocaleString()} Volumes Indexed</span>
          <h1 className="page-title" style={{ marginTop: '0.45rem' }}>All Books</h1>
          <p className="page-subtitle" style={{ maxWidth: 620, margin: '0.55rem auto 0' }}>
            Explore all 1,000 books across 10 literary rooms on a single smooth, lazy-loaded curved 3D bookshelf.
          </p>
        </div>

        <div className="bv-toolbar" style={{ marginBottom: '0.65rem' }}>
          <div className="bv-input-icon-wrap">
            <Search size={15} />
            <input
              id="all-books-search"
              name="search"
              type="text"
              className="bv-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search across all 1,000 books by title, author, genre, or category…"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`shelf-pill ${availability === 'full_public_domain' ? 'active' : ''}`}
              onClick={() => setAvailability(availability === 'full_public_domain' ? 'all' : 'full_public_domain')}
              title="Show only complete books you can read fully inside BookVerse"
            >
              Full Readable Only
            </button>
            <SlidersHorizontal size={14} color="var(--ink-muted)" />

            <select id="all-books-category" name="category" className="bv-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
              <option value="all">All 10 Categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name} ({cat.book_count})
                </option>
              ))}
            </select>

            <select id="all-books-availability" name="availability" className="bv-select" value={availability} onChange={(e) => setAvailability(e.target.value)} aria-label="Filter by availability">
              <option value="all">All Availability</option>
              <option value="full_public_domain">Full Public Domain</option>
              <option value="open_library_lending">Open Library Lending</option>
              <option value="authorized_preview">Authorized Preview</option>
            </select>

            <select id="all-books-sort" name="sort" className="bv-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort collection">
              <option value="featured">Sort: Featured</option>
              <option value="title_asc">Title (A → Z)</option>
              <option value="author_asc">Author (A → Z)</option>
              <option value="year_desc">Year (Newest)</option>
              <option value="year_asc">Year (Classic)</option>
              <option value="rating_desc">Sourced Rating</option>
            </select>
          </div>
        </div>

        {/* Fast Shelf Volume Jump Indicator */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.76rem',
            color: 'var(--ink-muted)',
            padding: '0 0.35rem'
          }}
        >
          <span>Loaded {books.length} of {totalCount.toLocaleString()} volumes (scroll near edge to stream more)</span>
          {totalCount > 40 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span>Jump to section:</span>
              <select
                id="all-books-jump"
                name="jumpSection"
                className="bv-select"
                style={{ height: 30, fontSize: '0.74rem', padding: '0 0.6rem' }}
                value={currentBatchPage}
                onChange={(e) => fetchBatch(Number(e.target.value), false)}
              >
                {Array.from({ length: totalPages }, (_, i) => {
                  const p = i + 1;
                  const from = (p - 1) * 40 + 1;
                  const to = Math.min(totalCount, p * 40);
                  return (
                    <option key={p} value={p}>
                      Volumes {from}–{to}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>
      </div>

      <CurvedBookshelf3D
        books={books}
        totalCount={totalCount}
        indexOffset={sectionStartOffset}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
        onSelectBook={onSelectBook}
        onRequestMore={handleRequestMore}
        loadingMore={loadingMore}
        loading={loading}
        emptyMessage="No books found across the catalog for that filter."
      />
    </div>
  );
}
