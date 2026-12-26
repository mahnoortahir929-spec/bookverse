import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import CurvedBookshelf3D from '../components/CurvedBookshelf3D.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function CategoryPage({ onSelectBook }) {
  const { slug } = useParams();
  const { categories } = useAuth();
  const [categoryInfo, setCategoryInfo] = useState(null);
  const [genres, setGenres] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [genre, setGenre] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState('featured');

  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Reset filters when navigating between categories
  useEffect(() => {
    setSearch('');
    setDebouncedSearch('');
    setGenre('all');
    setAvailability('all');
    setSort('featured');
    setActiveIndex(0);
    setBooks([]);
  }, [slug]);

  // Load category metadata + subgenres
  useEffect(() => {
    if (!slug) return;
    api
      .getCategory(slug)
      .then((data) => {
        setCategoryInfo(data.category);
        setGenres(data.genres || []);
      })
      .catch(() => setCategoryInfo(null));
  }, [slug]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 200);
    return () => clearTimeout(t);
  }, [search]);

  const fetchBooks = useCallback(
    async (pageNum = 1, append = false) => {
      if (!slug) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const data = await api.getBooks({
          category: slug,
          search: debouncedSearch,
          genre: genre !== 'all' ? genre : undefined,
          availability: availability !== 'all' ? availability : undefined,
          sort,
          page: pageNum,
          limit: 40
        });
        setBooks((prev) => (append ? [...prev, ...(data.books || [])] : data.books || []));
        setTotalCount(data.total || 0);
        setPage(pageNum);
        if (!append) {
          const list = data.books || [];
          setActiveIndex(list.length >= 7 ? 3 : Math.floor(list.length / 2));
        }
      } catch {
        if (!append) setBooks([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [slug, debouncedSearch, genre, availability, sort]
  );

  useEffect(() => {
    fetchBooks(1, false);
  }, [fetchBooks]);

  const handleRequestMore = useCallback(() => {
    if (loadingMore || books.length >= totalCount) return;
    fetchBooks(page + 1, true);
  }, [loadingMore, books.length, totalCount, page, fetchBooks]);

  const activeCategoryName = categoryInfo?.name || slug;

  return (
    <div style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
      <div className="bv-container">
        {/* Category Switcher Pills */}
        <div className="pill-strip" style={{ justifyContent: 'flex-start', marginBottom: '1.25rem' }}>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className={`shelf-pill ${cat.slug === slug ? 'active' : ''}`}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  backgroundColor: cat.slug === slug ? '#f6ead6' : cat.accent_color
                }}
              />
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Category Editorial Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
          <span className="eyebrow" style={{ color: categoryInfo?.accent_color || 'var(--accent-bronze)' }}>
            Dedicated 3D Bookshelf · {totalCount} {totalCount === 1 ? 'Book' : 'Books'}
            {!debouncedSearch && genre === 'all' && availability === 'all' && categoryInfo?.public_domain_count
              ? ` · ${categoryInfo.public_domain_count} Full Public-Domain Editions`
              : ''}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.45rem' }}>{activeCategoryName}</h1>
          {categoryInfo?.description && (
            <p className="page-subtitle" style={{ maxWidth: 640, margin: '0.55rem auto 0' }}>
              {categoryInfo.description}
            </p>
          )}
        </div>

        {/* Search, Filter & Sort Toolbar */}
        <div className="bv-toolbar" style={{ marginBottom: '0.75rem' }}>
          <div className="bv-input-icon-wrap">
            <Search size={15} />
            <input
              id="category-search"
              name="search"
              type="text"
              className="bv-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search within ${activeCategoryName} by title, author, or genre…`}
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

            <select id="category-genre" name="genre" className="bv-select" value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filter by subgenre">
              <option value="all">All Subgenres</option>
              {genres.map((g) => (
                <option key={g.genre} value={g.genre}>
                  {g.genre} ({g.count})
                </option>
              ))}
            </select>

            <select id="category-availability" name="availability" className="bv-select" value={availability} onChange={(e) => setAvailability(e.target.value)} aria-label="Filter by reading availability">
              <option value="all">All Availability</option>
              <option value="full_public_domain">Full Public Domain</option>
              <option value="open_library_lending">Open Library Lending</option>
              <option value="authorized_preview">Authorized Preview</option>
            </select>

            <select id="category-sort" name="sort" className="bv-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort books">
              <option value="featured">Sort: Featured</option>
              <option value="title_asc">Title (A → Z)</option>
              <option value="title_desc">Title (Z → A)</option>
              <option value="author_asc">Author (A → Z)</option>
              <option value="year_desc">Year (Newest)</option>
              <option value="year_asc">Year (Classic)</option>
              <option value="rating_desc">Sourced Rating</option>
              <option value="pages_asc">Length (Shortest)</option>
            </select>

            {(search || genre !== 'all' || availability !== 'all' || sort !== 'featured') && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSearch('');
                  setGenre('all');
                  setAvailability('all');
                  setSort('featured');
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Signature 3D Curved Bookshelf for this Category */}
      <CurvedBookshelf3D
        books={books}
        totalCount={totalCount}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
        onSelectBook={onSelectBook}
        onRequestMore={handleRequestMore}
        loadingMore={loadingMore}
        loading={loading}
        emptyMessage={`No books in ${activeCategoryName} match your filter.`}
        showCategoryBadge={false}
      />
    </div>
  );
}
