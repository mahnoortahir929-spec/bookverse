import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X, BookOpen, Heart, Bookmark, Clock, Star, ExternalLink, Layers, Calendar, Globe } from 'lucide-react';
import BookCover from './BookCover.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, formatReadingTime, formatYear, getAvailabilityMeta } from '../services/api.js';

export default function BookDetailsModal({ book: initialBook, bookId, onClose }) {
  const { user, libraryIds, toggleLibraryBook, openAuthModal } = useAuth();
  const [book, setBook] = useState(initialBook || null);
  const [loading, setLoading] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);
  const [busyBm, setBusyBm] = useState(false);
  const [busyLib, setBusyLib] = useState(false);
  const [toast, setToast] = useState('');

  const targetId = bookId || initialBook?.id;

  useEffect(() => {
    if (!targetId) return;
    let cancelled = false;
    setLoading(true);
    api
      .getBook(targetId)
      .then((data) => {
        if (cancelled) return;
        setBook(data.book);
        setBookmarked((data.book.bookmarks || []).length > 0);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [targetId, user]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!targetId) return null;

  const isSaved = book ? libraryIds.has(book.id) || book.inLibrary : false;
  const availability = book ? getAvailabilityMeta(book.reading_availability) : null;

  const handleToggleLibrary = async () => {
    if (!book) return;
    setBusyLib(true);
    try {
      const res = await toggleLibraryBook(book.id);
      if (res === true) setToast('Added to My Library');
      else if (res === false) setToast('Removed from My Library');
      if (res !== null) {
        setBook((prev) => (prev ? { ...prev, inLibrary: res } : prev));
        setTimeout(() => setToast(''), 2200);
      }
    } finally {
      setBusyLib(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!book) return;
    if (!user) {
      openAuthModal('Sign in to bookmark books and pages.');
      return;
    }
    setBusyBm(true);
    try {
      const pageToMark = book.progress?.current_page || 1;
      if (bookmarked) {
        await api.deleteBookmarkByBookPage(book.id, pageToMark);
        setBookmarked(false);
        setToast('Bookmark removed');
      } else {
        await api.addBookmark({
          bookId: book.id,
          pageNumber: pageToMark,
          note: `Saved from book details (${book.title})`
        });
        setBookmarked(true);
        setToast(`Bookmarked page ${pageToMark}`);
      }
      setTimeout(() => setToast(''), 2200);
    } catch (err) {
      setToast(err.message);
    } finally {
      setBusyBm(false);
    }
  };

  return (
    <div className="bv-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Book details">
      <motion.div
        className="bv-modal-card"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <button type="button" className="icon-btn bv-modal-close" onClick={onClose} aria-label="Close details">
          <X size={18} />
        </button>

        {!book ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
            {loading ? 'Loading edition details…' : 'Book not found.'}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '2.5rem',
              padding: '2.5rem'
            }}
          >
            {/* Cover Showcase */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.25rem' }}>
              <div
                style={{
                  width: 240,
                  height: 360,
                  filter: 'drop-shadow(0 28px 36px rgba(32, 22, 12, 0.28))'
                }}
              >
                <BookCover book={book} size="L" priority />
              </div>

              {book.progress && (
                <div style={{ width: 240 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '0.35rem' }}>
                    <span>Reading progress</span>
                    <span>{Math.round(book.progress.progress_percent)}% · p. {book.progress.current_page}</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 999, background: 'var(--bg-warm)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, book.progress.progress_percent)}%`,
                        height: '100%',
                        background: 'var(--accent-bronze)'
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Metadata & Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <Link
                  to={`/category/${book.category_slug}`}
                  onClick={onClose}
                  className="badge"
                  style={{ borderColor: book.category_color, color: book.category_color }}
                >
                  {book.category_name}
                </Link>
                {availability && <span className={availability.className}>{availability.label}</span>}
              </div>

              <div>
                <h2
                  className="serif"
                  style={{ fontSize: 'clamp(2rem, 3.2vw, 2.75rem)', lineHeight: 1.06, margin: '0 0 0.35rem', fontWeight: 500 }}
                >
                  {book.title}
                </h2>
                <p style={{ margin: 0, fontSize: '1rem', color: 'var(--ink-secondary)' }}>by {book.author}</p>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.65rem 1.35rem',
                  fontSize: '0.8rem',
                  color: 'var(--ink-secondary)',
                  padding: '0.8rem 0',
                  borderTop: '1px solid var(--border-hairline)',
                  borderBottom: '1px solid var(--border-hairline)'
                }}
              >
                {book.genre && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Layers size={13} color="var(--accent-bronze)" /> {book.genre}
                  </span>
                )}
                {book.publication_year && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Calendar size={13} color="var(--accent-bronze)" /> {formatYear(book.publication_year)}
                  </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Globe size={13} color="var(--accent-bronze)" /> {book.language || 'English'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Clock size={13} color="var(--accent-bronze)" /> {formatReadingTime(book.page_count)}
                  {book.page_count ? ` (${book.page_count} pp.)` : ''}
                </span>
                {book.rating !== null && book.rating !== undefined && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--ink-primary)', fontWeight: 500 }}>
                    <Star size={13} fill="#967247" color="#967247" /> {Number(book.rating).toFixed(2)} / 5
                  </span>
                )}
              </div>

              <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.72, color: 'var(--ink-secondary)' }}>
                {book.description}
              </p>

              <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                {book.reading_availability === 'full_public_domain'
                  ? 'Complete public-domain edition available to read in full inside BookVerse.'
                  : book.reading_availability === 'open_library_lending'
                    ? 'Authorized preview available inside BookVerse, with official borrowing through Open Library.'
                    : 'Copyrighted work — BookVerse provides verified bibliographic details and authorized preview excerpts only.'}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.4rem' }}>
                <Link
                  to={book.progress ? `/read/${book.id}?page=${book.progress.current_page}` : `/read/${book.id}`}
                  className="btn btn-primary"
                  onClick={onClose}
                >
                  <BookOpen size={15} />
                  {book.progress
                    ? `Continue Reading · p. ${book.progress.current_page}`
                    : book.reading_availability === 'full_public_domain'
                      ? 'Read Now'
                      : 'Open Preview'}
                </Link>

                <button
                  type="button"
                  className={`btn ${isSaved ? 'btn-bronze' : 'btn-outline'}`}
                  disabled={busyLib}
                  onClick={handleToggleLibrary}
                >
                  <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'In My Library' : 'Add to My Library'}
                </button>

                <button
                  type="button"
                  className={`btn ${bookmarked ? 'btn-bronze' : 'btn-outline'}`}
                  disabled={busyBm}
                  onClick={handleToggleBookmark}
                >
                  <Bookmark size={15} fill={bookmarked ? 'currentColor' : 'none'} />
                  {bookmarked ? 'Bookmarked' : 'Add to Bookmarks'}
                </button>
              </div>

              {book.external_read_url && (
                <a
                  href={book.external_read_url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.78rem',
                    color: 'var(--accent-bronze)',
                    marginTop: '0.2rem'
                  }}
                >
                  View official edition source <ExternalLink size={12} />
                </a>
              )}

              {toast && (
                <div style={{ fontSize: '0.78rem', color: '#365032', fontWeight: 500, marginTop: '0.15rem' }}>
                  ✓ {toast}
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
