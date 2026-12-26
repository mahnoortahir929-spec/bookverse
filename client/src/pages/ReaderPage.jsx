import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Sun,
  Moon,
  BookOpen,
  List,
  X,
  ExternalLink,
  Minus,
  Plus,
  Trash2,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

function renderFormattedParagraph(text) {
  const parts = String(text || '').split(/(_[^_]+_)/g);
  return parts.map((part, idx) => {
    if (part.length > 2 && part.startsWith('_') && part.endsWith('_')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

const THEMES = {
  light: {
    bg: '#f7f3eb',
    paper: '#fdfbf6',
    ink: '#1f1c18',
    muted: '#6f665c',
    border: 'rgba(28,25,23,0.1)',
    accent: '#967247'
  },
  sepia: {
    bg: '#efe3cc',
    paper: '#f6ebd7',
    ink: '#3a2b1d',
    muted: '#735a43',
    border: 'rgba(58,43,29,0.14)',
    accent: '#8a5828'
  },
  dark: {
    bg: '#161412',
    paper: '#1e1b18',
    ink: '#eae2d3',
    muted: '#9b9183',
    border: 'rgba(234,226,211,0.11)',
    accent: '#c9a473'
  }
};

export default function ReaderPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user, updatePreferences, openAuthModal } = useAuth();

  const [book, setBook] = useState(null);
  const [content, setContent] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [fontSize, setFontSize] = useState(user?.preferences?.fontSize || 18);
  const [theme, setTheme] = useState(user?.preferences?.theme || 'light');

  const [drawerOpen, setDrawerOpen] = useState(null); // 'toc' | 'bookmarks' | null
  const [focusMode, setFocusMode] = useState(false);
  const [bookmarks, setBookmarks] = useState([]);
  const [bookmarkNote, setBookmarkNote] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [relatedFullBooks, setRelatedFullBooks] = useState([]);
  const saveTimerRef = useRef(null);

  // Harmonize top navbar with reader theme & focus mode
  useEffect(() => {
    document.documentElement.dataset.readerTheme = theme;
    return () => {
      delete document.documentElement.dataset.readerTheme;
    };
  }, [theme]);

  useEffect(() => {
    if (focusMode) document.documentElement.dataset.readerFocus = 'true';
    else delete document.documentElement.dataset.readerFocus;
    return () => {
      delete document.documentElement.dataset.readerFocus;
    };
  }, [focusMode]);

  // Sync reader prefs from user profile when loaded
  useEffect(() => {
    if (user?.preferences) {
      if (user.preferences.fontSize) setFontSize(user.preferences.fontSize);
      if (user.preferences.theme && THEMES[user.preferences.theme]) setTheme(user.preferences.theme);
    }
  }, [user?.id]);

  // Load book metadata + content
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([api.getBook(id), api.getBookContent(id)])
      .then(([bookRes, contentRes]) => {
        if (cancelled) return;
        setBook(bookRes.book);
        setContent(contentRes);
        setBookmarks(bookRes.book.bookmarks || []);

        const queryPage = parseInt(searchParams.get('page'), 10);
        const total = Math.max(1, contentRes.totalPages || 1);
        if (Number.isInteger(queryPage) && queryPage >= 1) {
          setCurrentPage(Math.min(total, queryPage));
        } else if (bookRes.book.progress?.current_page) {
          setCurrentPage(Math.min(total, Math.max(1, bookRes.book.progress.current_page)));
        } else {
          setCurrentPage(1);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load this book.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, searchParams, user?.id]);

  // Fetch same-category complete readable books when viewing an authorized preview
  useEffect(() => {
    if (!book || !content || content.content_type === 'full_public_domain') {
      setRelatedFullBooks([]);
      return;
    }
    api
      .getBooks({ category: book.category_slug, availability: 'full_public_domain', limit: 3 })
      .then((res) => setRelatedFullBooks((res.books || []).filter((b) => b.id !== book.id).slice(0, 3)))
      .catch(() => setRelatedFullBooks([]));
  }, [book?.id, book?.category_slug, content?.content_type]);

  // Auto-save reading progress on page change (debounced)
  const totalPages = Math.max(1, content?.totalPages || 1);
  useEffect(() => {
    if (!user || !content || !book) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      api
        .saveProgress(book.id, { currentPage, totalPages })
        .then(() => {
          setSaveStatus('Saved');
          setTimeout(() => setSaveStatus(''), 1400);
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(saveTimerRef.current);
  }, [currentPage, totalPages, user, content, book]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(totalPages, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'Escape') {
        setDrawerOpen(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalPages]);

  const applyTheme = useCallback(
    (nextTheme) => {
      setTheme(nextTheme);
      if (user) updatePreferences({ theme: nextTheme }).catch(() => {});
    },
    [user, updatePreferences]
  );

  const adjustFontSize = useCallback(
    (delta) => {
      setFontSize((prev) => {
        const next = Math.min(26, Math.max(14, prev + delta));
        if (user) updatePreferences({ fontSize: next }).catch(() => {});
        return next;
      });
    },
    [user, updatePreferences]
  );

  const currentBookmark = bookmarks.find((bm) => bm.page_number === currentPage);

  const handleToggleBookmark = async () => {
    if (!user) {
      openAuthModal('Sign in to bookmark pages and sync reading progress.');
      return;
    }
    try {
      if (currentBookmark) {
        await api.deleteBookmark(currentBookmark.id);
        setBookmarks((prev) => prev.filter((b) => b.id !== currentBookmark.id));
        setSaveStatus('Bookmark removed');
      } else {
        const pageObj = content?.pages?.[currentPage - 1];
        const res = await api.addBookmark({
          bookId: book.id,
          pageNumber: currentPage,
          note: bookmarkNote.trim() || `${pageObj?.chapterTitle || 'Page ' + currentPage}`
        });
        setBookmarks((prev) => [...prev.filter((b) => b.page_number !== currentPage), res.bookmark].sort((a, b) => a.page_number - b.page_number));
        setBookmarkNote('');
        setSaveStatus('Page bookmarked');
      }
      setTimeout(() => setSaveStatus(''), 1800);
    } catch (err) {
      setSaveStatus(err.message);
    }
  };

  const handleRemoveBookmark = async (bmId) => {
    await api.deleteBookmark(bmId);
    setBookmarks((prev) => prev.filter((b) => b.id !== bmId));
  };

  const palette = THEMES[theme] || THEMES.light;
  const pageData = content?.pages?.[currentPage - 1] || null;
  const progressPct = Math.round((currentPage / totalPages) * 1000) / 10;
  const chapterOneEntry = (content?.toc || []).find((entry) => /^chapter\s+(?:i|1|one)\b/i.test(entry.title));
  const showJumpToChapterOne = chapterOneEntry && chapterOneEntry.startPage > 1 && currentPage < chapterOneEntry.startPage;

  if (loading) {
    return (
      <div style={{ minHeight: 'calc(100vh - 72px)', display: 'grid', placeItems: 'center', color: 'var(--ink-muted)' }}>
        Opening volume…
      </div>
    );
  }

  if (error || !book || !content) {
    return (
      <div className="bv-container" style={{ paddingTop: '4rem', textAlign: 'center' }}>
        <h2 className="serif" style={{ fontSize: '2rem' }}>{error || 'Volume not found'}</h2>
        <Link to="/" className="btn btn-outline">Return to Library</Link>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: 'calc(100vh - var(--nav-height))',
        backgroundColor: palette.bg,
        color: palette.ink,
        transition: 'background-color 0.28s ease, color 0.28s ease',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative'
      }}
    >
      {/* Top Progress Hairline */}
      <div style={{ position: 'sticky', top: focusMode ? 0 : 'var(--nav-height)', zIndex: 40, height: 3, background: palette.border }}>
        <div
          style={{
            height: '100%',
            width: `${Math.min(100, progressPct)}%`,
            background: palette.accent,
            transition: 'width 0.25s ease'
          }}
        />
      </div>

      {/* Minimal Reader Control Bar */}
      <div
        style={{
          position: 'sticky',
          top: focusMode ? '3px' : 'calc(var(--nav-height) + 3px)',
          zIndex: 35,
          background: palette.bg,
          borderBottom: `1px solid ${palette.border}`,
          padding: '0.65rem 1.25rem'
        }}
      >
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <Link
              to={`/category/${book.category_slug}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: palette.muted }}
            >
              <ArrowLeft size={15} /> Back
            </Link>
            <span style={{ color: palette.border }}>|</span>
            <div style={{ minWidth: 0 }}>
              <div className="serif" style={{ fontSize: '1.12rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 320 }}>
                {book.title}
              </div>
              <div style={{ fontSize: '0.7rem', color: palette.muted }}>{book.author}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {saveStatus && (
              <span style={{ fontSize: '0.7rem', color: palette.accent, marginRight: '0.25rem' }}>{saveStatus}</span>
            )}

            <button
              type="button"
              onClick={() => adjustFontSize(-1)}
              title="Decrease font size"
              style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.ink, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              <Minus size={13} />
            </button>
            <span style={{ fontSize: '0.72rem', minWidth: 34, textAlign: 'center', color: palette.muted }}>{fontSize}px</span>
            <button
              type="button"
              onClick={() => adjustFontSize(1)}
              title="Increase font size"
              style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.ink, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              <Plus size={13} />
            </button>

            <button
              type="button"
              onClick={() => applyTheme('light')}
              title="Light reading mode"
              style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${theme === 'light' ? palette.accent : palette.border}`, background: '#fdfbf6', color: '#1f1c18', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              <Sun size={13} />
            </button>
            <button
              type="button"
              onClick={() => applyTheme('sepia')}
              title="Sepia reading mode"
              style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${theme === 'sepia' ? palette.accent : palette.border}`, background: '#efe3cc', color: '#3a2b1d', cursor: 'pointer', fontSize: '0.68rem', fontWeight: 600 }}
            >
              Aa
            </button>
            <button
              type="button"
              onClick={() => applyTheme('dark')}
              title="Dark reading mode"
              style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${theme === 'dark' ? palette.accent : palette.border}`, background: '#1e1b18', color: '#eae2d3', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              <Moon size={13} />
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(drawerOpen === 'toc' ? null : 'toc')}
              title="Table of contents"
              style={{ height: 32, padding: '0 0.65rem', borderRadius: 8, border: `1px solid ${palette.border}`, background: drawerOpen === 'toc' ? palette.accent : 'transparent', color: drawerOpen === 'toc' ? '#fff' : palette.ink, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.74rem' }}
            >
              <List size={14} /> Contents
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(drawerOpen === 'bookmarks' ? null : 'bookmarks')}
              title="Bookmarks in this book"
              style={{ height: 32, padding: '0 0.65rem', borderRadius: 8, border: `1px solid ${palette.border}`, background: drawerOpen === 'bookmarks' ? palette.accent : 'transparent', color: drawerOpen === 'bookmarks' ? '#fff' : palette.ink, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.74rem' }}
            >
              <BookOpen size={13} /> {bookmarks.length}
            </button>

            <button
              type="button"
              onClick={handleToggleBookmark}
              title={currentBookmark ? 'Remove bookmark on this page' : 'Bookmark current page'}
              style={{
                height: 32,
                padding: '0 0.75rem',
                borderRadius: 8,
                border: `1px solid ${currentBookmark ? palette.accent : palette.border}`,
                background: currentBookmark ? palette.accent : 'transparent',
                color: currentBookmark ? '#fff' : palette.ink,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.74rem'
              }}
            >
              <Bookmark size={13} fill={currentBookmark ? 'currentColor' : 'none'} />
              {currentBookmark ? 'Bookmarked' : 'Bookmark'}
            </button>

            <button
              type="button"
              onClick={() => setFocusMode((v) => !v)}
              title={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
              aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
              style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${focusMode ? palette.accent : palette.border}`, background: focusMode ? palette.accent : 'transparent', color: focusMode ? '#fff' : palette.ink, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              {focusMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Reading Sheet */}
      <div style={{ flex: 1, padding: '2.25rem 1.25rem 3rem' }}>
        <article
          style={{
            maxWidth: 740,
            margin: '0 auto',
            minHeight: '62vh',
            background: palette.paper,
            border: `1px solid ${palette.border}`,
            borderRadius: 16,
            padding: 'clamp(1.75rem, 5vw, 3.6rem) clamp(1.5rem, 5vw, 4rem)',
            boxShadow: theme === 'dark' ? '0 30px 60px -24px rgba(0,0,0,0.65)' : '0 24px 60px -28px rgba(42,31,20,0.18)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            {/* Honest Source / Copyright Notice Banner */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                fontSize: '0.7rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: palette.muted,
                borderBottom: `1px solid ${palette.border}`,
                paddingBottom: '0.85rem',
                marginBottom: '2rem'
              }}
            >
              <span>{content.content_type === 'full_public_domain' ? 'Public Domain Full Edition' : 'Authorized Preview'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                {showJumpToChapterOne && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage(chapterOneEntry.startPage);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: 999,
                      border: `1px solid ${palette.accent}`,
                      background: 'transparent',
                      color: palette.accent,
                      fontSize: '0.65rem',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      cursor: 'pointer'
                    }}
                  >
                    Jump to Chapter I →
                  </button>
                )}
                <span>{pageData?.chapterTitle}</span>
              </span>
            </div>

            {pageData?.isChapterStart && (
              <h2
                className="serif"
                style={{
                  fontSize: 'clamp(1.7rem, 3vw, 2.3rem)',
                  fontWeight: 500,
                  margin: '0 0 1.6rem',
                  color: palette.ink,
                  textAlign: 'center',
                  lineHeight: 1.2
                }}
              >
                {pageData.chapterTitle}
              </h2>
            )}

            <div
              style={{
                fontFamily: 'var(--font-reader)',
                fontSize: `${fontSize}px`,
                lineHeight: 1.82,
                color: palette.ink
              }}
            >
              {(pageData?.paragraphs || []).map((para, i) => (
                <p
                  key={i}
                  style={{
                    margin: '0 0 1.3em',
                    textAlign: 'justify',
                    hyphens: 'auto'
                  }}
                >
                  {renderFormattedParagraph(para)}
                </p>
              ))}
            </div>

            {/* External Official Edition Link for Authorized Previews */}
            {content.content_type !== 'full_public_domain' && content.external_read_url && (
              <div
                style={{
                  marginTop: '2rem',
                  padding: '1.15rem 1.25rem',
                  borderRadius: 12,
                  border: `1px solid ${palette.border}`,
                  background: palette.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}
              >
                <div style={{ fontSize: '0.8rem', color: palette.muted }}>
                  Source: {content.source_attribution}
                </div>
                <a
                  href={content.external_read_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-bronze btn-sm"
                >
                  Open Official Edition <ExternalLink size={12} />
                </a>
              </div>
            )}

            {/* Direct Read Now Suggestions in the Same Category */}
            {content.content_type !== 'full_public_domain' && relatedFullBooks.length > 0 && (
              <div
                style={{
                  marginTop: '1.25rem',
                  padding: '1.25rem 1.35rem',
                  borderRadius: 12,
                  border: `1px solid ${palette.border}`,
                  background: palette.bg
                }}
              >
                <div style={{ fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: palette.accent, fontWeight: 600, marginBottom: '0.85rem' }}>
                  Read Complete Books in {book.category_name} Right Here
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {relatedFullBooks.map((rb) => (
                    <div
                      key={rb.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                        paddingBottom: '0.55rem',
                        borderBottom: `1px solid ${palette.border}`
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="serif" style={{ fontSize: '1.15rem', fontWeight: 600, color: palette.ink }}>
                          {rb.title}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: palette.muted }}>
                          by {rb.author}{rb.page_count ? ` · ${rb.page_count} pp.` : ''}
                        </div>
                      </div>
                      <Link
                        to={`/read/${rb.id}`}
                        className="btn btn-primary btn-sm"
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      >
                        <BookOpen size={12} /> Read Now
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              marginTop: '2.5rem',
              paddingTop: '1rem',
              borderTop: `1px solid ${palette.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.74rem',
              color: palette.muted
            }}
          >
            <span>{book.title}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              Page {currentPage} of {totalPages} · {progressPct}%
            </span>
          </div>
        </article>

        {/* Bottom Page Turning Controls */}
        <div
          style={{
            maxWidth: 740,
            margin: '1.5rem auto 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            style={{ color: palette.ink, borderColor: palette.border, background: palette.paper }}
            disabled={currentPage <= 1}
            onClick={() => {
              setCurrentPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <ChevronLeft size={16} /> Previous Page
          </button>

          <input
            type="range"
            min={1}
            max={totalPages}
            value={currentPage}
            onChange={(e) => setCurrentPage(Number(e.target.value))}
            aria-label="Jump to page"
            style={{ flex: 1, accentColor: palette.accent, cursor: 'pointer' }}
          />

          <button
            type="button"
            className="btn btn-outline"
            style={{ color: palette.ink, borderColor: palette.border, background: palette.paper }}
            disabled={currentPage >= totalPages}
            onClick={() => {
              setCurrentPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Next Page <ChevronRight size={16} />
          </button>
        </div>

        <p style={{ textAlign: 'center', fontSize: '0.72rem', color: palette.muted, marginTop: '0.9rem' }}>
          {content.source_attribution}
          {content.total_words ? ` · ${content.total_words.toLocaleString()} words` : ''}
        </p>
      </div>

      {/* Slide-over Drawer for TOC / Bookmarks */}
      {drawerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 180,
            background: 'rgba(18,14,10,0.42)',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
          onClick={() => setDrawerOpen(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(360px, 90vw)',
              height: '100%',
              background: palette.paper,
              color: palette.ink,
              borderLeft: `1px solid ${palette.border}`,
              padding: '1.5rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${palette.border}`, paddingBottom: '0.75rem' }}>
              <h3 className="serif" style={{ fontSize: '1.5rem', margin: 0 }}>
                {drawerOpen === 'toc' ? 'Table of Contents' : 'Page Bookmarks'}
              </h3>
              <button type="button" className="icon-btn" aria-label="Close drawer" onClick={() => setDrawerOpen(null)} style={{ width: 32, height: 32 }}>
                <X size={15} />
              </button>
            </div>

            {drawerOpen === 'toc' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {(content.toc || []).map((entry) => (
                  <button
                    key={entry.chapterIndex}
                    type="button"
                    onClick={() => {
                      setCurrentPage(entry.startPage);
                      setDrawerOpen(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.6rem 0.7rem',
                      borderRadius: 8,
                      border: 'none',
                      background: pageData?.chapterIndex === entry.chapterIndex ? palette.bg : 'transparent',
                      color: palette.ink,
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.84rem'
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '0.5rem' }}>
                      {entry.title}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: palette.muted, flexShrink: 0 }}>p. {entry.startPage}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                {!user ? (
                  <p style={{ fontSize: '0.85rem', color: palette.muted }}>
                    Sign in to save page bookmarks across devices.
                  </p>
                ) : (
                  <>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        id="reader-bookmark-note"
                        name="bookmarkNote"
                        aria-label="Bookmark note"
                        className="bv-input"
                        style={{ flex: 1, background: palette.bg, color: palette.ink, borderColor: palette.border }}
                        placeholder="Optional note for this page…"
                        value={bookmarkNote}
                        onChange={(e) => setBookmarkNote(e.target.value)}
                      />
                      <button type="button" className="btn btn-bronze btn-sm" onClick={handleToggleBookmark}>
                        Save p. {currentPage}
                      </button>
                    </div>
                    {bookmarks.length === 0 ? (
                      <p style={{ fontSize: '0.84rem', color: palette.muted }}>No bookmarks in this book yet.</p>
                    ) : (
                      bookmarks.map((bm) => (
                        <div
                          key={bm.id}
                          style={{
                            padding: '0.75rem',
                            borderRadius: 10,
                            border: `1px solid ${palette.border}`,
                            background: palette.bg,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '0.5rem'
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentPage(bm.page_number);
                              setDrawerOpen(null);
                            }}
                            style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: palette.ink, cursor: 'pointer', flex: 1 }}
                          >
                            <div style={{ fontSize: '0.74rem', fontWeight: 600, color: palette.accent }}>
                              Page {bm.page_number}
                            </div>
                            <div style={{ fontSize: '0.8rem', marginTop: '0.2rem', color: palette.muted }}>{bm.note || 'Saved passage'}</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBookmark(bm.id)}
                            style={{ background: 'none', border: 'none', color: palette.muted, cursor: 'pointer' }}
                            title="Remove bookmark"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
