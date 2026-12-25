import React, { useState, useEffect } from 'react';

function resolveCoverSrc(url, size = 'M') {
  if (!url) return '';
  if (url.includes('covers.openlibrary.org/b/id/') && size === 'M') {
    return url.replace('-L.jpg', '-M.jpg');
  }
  return url;
}

export default function BookCover({
  book,
  size = 'M',
  showRibbon = false,
  priority = false,
  className = ''
}) {
  const [failed, setFailed] = useState(false);
  const src = resolveCoverSrc(book?.cover_url, size);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const accent = book?.category_color || '#4A3A2E';

  return (
    <div className={`bv-book-physical ${className}`} style={{ backgroundColor: accent }}>
      {!failed && src ? (
        <img
          src={src}
          alt={book?.title ? `${book.title} cover` : 'Book cover'}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={(e) => {
            // Open Library returns a 1x1 stub image when a cover ID is empty
            if (e.currentTarget.naturalWidth > 0 && e.currentTarget.naturalWidth < 20) {
              setFailed(true);
            }
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className="bv-book-fallback"
          style={{
            background: `linear-gradient(155deg, ${accent} 0%, #241b15 100%)`
          }}
        >
          <div className="bv-book-fallback-frame">
            <span style={{ fontSize: '0.58rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#d7bc92' }}>
              {book?.category_name || 'BookVerse'}
            </span>
            <div className="bv-book-fallback-title">{book?.title || 'Untitled Volume'}</div>
            <div className="bv-book-fallback-author">{book?.author || 'Unknown Author'}</div>
          </div>
        </div>
      )}

      <div className="bv-book-spine-groove" />
      <div className="bv-book-sheen" />
      {showRibbon && book?.reading_availability === 'full_public_domain' && (
        <span className="shelf-pd-ribbon">Full Text</span>
      )}
    </div>
  );
}
