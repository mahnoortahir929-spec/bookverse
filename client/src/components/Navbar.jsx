import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronDown, Search, User, Shield, Menu, X, Bookmark, Library } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({ onOpenSearch }) {
  const { user, categories, openAuthModal } = useAuth();
  const [catOpen, setCatOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCatOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="bv-navbar">
      <div className="bv-navbar-inner">
        <Link to="/" className="bv-logo" onClick={() => setMobileOpen(false)}>
          <span className="bv-logo-mark">
            <BookOpen size={15} strokeWidth={1.7} />
          </span>
          <span>BookVerse</span>
        </Link>

        <nav className="bv-nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `bv-nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/books" className={({ isActive }) => `bv-nav-link ${isActive ? 'active' : ''}`}>
            All Books
          </NavLink>

          <div
            className="bv-dropdown-wrap"
            ref={dropdownRef}
            onMouseEnter={() => setCatOpen(true)}
            onMouseLeave={() => setCatOpen(false)}
          >
            <button
              type="button"
              className="bv-nav-link"
              aria-expanded={catOpen}
              onClick={() => setCatOpen((v) => !v)}
            >
              Categories
              <ChevronDown size={14} style={{ transform: catOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
            </button>

            {catOpen && (
              <div className="bv-dropdown-panel" role="menu">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/category/${cat.slug}`}
                    className="bv-dropdown-item"
                    onClick={() => setCatOpen(false)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
                      <span className="dot" style={{ backgroundColor: cat.accent_color }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cat.name}
                      </span>
                    </span>
                    <span className="bv-dropdown-count">{cat.book_count}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <NavLink to="/library" className={({ isActive }) => `bv-nav-link ${isActive ? 'active' : ''}`}>
            My Library
          </NavLink>
          <NavLink to="/bookmarks" className={({ isActive }) => `bv-nav-link ${isActive ? 'active' : ''}`}>
            Bookmarks
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => `bv-nav-link ${isActive ? 'active' : ''}`}>
              <Shield size={13} />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="bv-nav-actions">
          <button
            type="button"
            className="bv-search-pill"
            onClick={onOpenSearch}
            aria-label="Global search"
          >
            <Search size={14} />
            <span>Search</span>
            <kbd className="bv-search-kbd">⌘K</kbd>
          </button>

          {user ? (
            <Link to="/profile" className="icon-btn" title={`${user.name} — Profile`} aria-label="Profile">
              <User size={17} strokeWidth={1.7} />
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => openAuthModal('Sign in to save books, track reading progress, and sync bookmarks.')}
            >
              Profile
            </button>
          )}

          <button
            type="button"
            className="icon-btn bv-mobile-toggle"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            top: 'var(--nav-height)',
            left: 0,
            right: 0,
            bottom: 0,
            background: 'var(--bg-paper)',
            zIndex: 85,
            padding: '1.5rem',
            overflowY: 'auto'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.5rem' }}>
            <Link to="/" className="btn btn-outline" onClick={() => setMobileOpen(false)}>Home</Link>
            <Link to="/books" className="btn btn-outline" onClick={() => setMobileOpen(false)}>All Books (1,000)</Link>
            <Link to="/library" className="btn btn-outline" onClick={() => setMobileOpen(false)}>
              <Library size={15} /> My Library
            </Link>
            <Link to="/bookmarks" className="btn btn-outline" onClick={() => setMobileOpen(false)}>
              <Bookmark size={15} /> Bookmarks
            </Link>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setMobileOpen(false);
                navigate('/search');
              }}
            >
              <Search size={15} /> Search Catalog
            </button>
            {user?.role === 'admin' && (
              <Link to="/admin" className="btn btn-bronze" onClick={() => setMobileOpen(false)}>
                <Shield size={15} /> Admin Dashboard
              </Link>
            )}
          </div>
          <p className="eyebrow" style={{ marginBottom: '0.75rem' }}>Ten Categories</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className="bv-dropdown-item"
                style={{ border: '1px solid var(--border-hairline)' }}
                onClick={() => setMobileOpen(false)}
              >
                <span style={{ display: 'flex', alignItems: 'center' }}>
                  <span className="dot" style={{ backgroundColor: cat.accent_color }} />
                  {cat.name}
                </span>
                <span className="bv-dropdown-count">{cat.book_count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
