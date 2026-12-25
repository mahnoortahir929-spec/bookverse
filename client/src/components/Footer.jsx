import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bv-footer">
      <div className="bv-footer-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <BookOpen size={16} color="var(--accent-bronze)" />
          <span className="serif" style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--ink-primary)' }}>
            BookVerse
          </span>
          <span>· Archival 3D Digital Library</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.2rem' }}>
          <Link to="/">Home</Link>
          <Link to="/books">All 1,000 Books</Link>
          <Link to="/library">My Library</Link>
          <Link to="/bookmarks">Bookmarks</Link>
          <Link to="/search">Search</Link>
          <Link to="/admin">Admin</Link>
        </div>
        <div style={{ fontSize: '0.72rem' }}>
          Public-domain texts via Project Gutenberg · Catalog & covers via Open Library
        </div>
      </div>
    </footer>
  );
}
