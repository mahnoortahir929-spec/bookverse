import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, LogOut, Shield, BookOpen, Bookmark, Library, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const { user, logout, login, updatePreferences, openAuthModal, refreshUser } = useAuth();
  const [fontSize, setFontSize] = useState(user?.preferences?.fontSize || 18);
  const [theme, setTheme] = useState(user?.preferences?.theme || 'light');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (user) {
      refreshUser();
    }
  }, []);

  useEffect(() => {
    if (user?.preferences) {
      setFontSize(user.preferences.fontSize || 18);
      setTheme(user.preferences.theme || 'light');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="bv-container" style={{ paddingTop: '5rem', maxWidth: 520, textAlign: 'center' }}>
        <User size={40} color="var(--accent-bronze)" strokeWidth={1.3} style={{ marginBottom: '1rem' }} />
        <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Reader Profile</h1>
        <p className="page-subtitle" style={{ marginTop: '0.65rem' }}>
          Sign in to customize your reading environment, synchronize progress, and manage your personal library.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', marginTop: '1.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal()}>Sign In / Register</button>
          <button type="button" className="btn btn-outline" onClick={() => login('reader@bookverse.app', 'Reader123!')}>Demo Reader</button>
          <button type="button" className="btn btn-outline" onClick={() => login('admin@bookverse.app', 'Admin123!')}>Demo Admin</button>
        </div>
        <p style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '1.25rem' }}>
          Demo Reader: <code>reader@bookverse.app</code> / <code>Reader123!</code><br />
          Demo Admin: <code>admin@bookverse.app</code> / <code>Admin123!</code>
        </p>
      </div>
    );
  }

  const handleSavePrefs = async () => {
    await updatePreferences({ fontSize, theme });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="bv-container" style={{ paddingTop: '2.6rem', paddingBottom: '4rem', maxWidth: 820 }}>
      <div
        style={{
          padding: '2.2rem',
          borderRadius: 20,
          border: '1px solid var(--border-hairline)',
          background: 'rgba(251, 249, 244, 0.88)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.5rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: 'var(--ink-primary)',
              color: '#f6ead6',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--font-serif)',
              fontSize: '2rem',
              fontWeight: 600
            }}
          >
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <span className="eyebrow">{user.role === 'admin' ? 'Library Administrator' : 'BookVerse Member'}</span>
            <h1 className="serif" style={{ fontSize: '2.2rem', fontWeight: 500, margin: '0.15rem 0 0' }}>{user.name}</h1>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>{user.email}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {user.role === 'admin' && (
            <Link to="/admin" className="btn btn-bronze btn-sm">
              <Shield size={14} /> Admin Dashboard
            </Link>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>

      {/* Reading Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
        <Link to="/library" style={{ padding: '1.4rem', borderRadius: 16, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.82)' }}>
          <Library size={18} color="var(--accent-bronze)" />
          <div className="serif" style={{ fontSize: '2.2rem', fontWeight: 500, marginTop: '0.35rem' }}>{user.stats?.libraryCount ?? 0}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Saved in My Library</div>
        </Link>
        <Link to="/library" style={{ padding: '1.4rem', borderRadius: 16, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.82)' }}>
          <BookOpen size={18} color="var(--accent-bronze)" />
          <div className="serif" style={{ fontSize: '2.2rem', fontWeight: 500, marginTop: '0.35rem' }}>{user.stats?.readingCount ?? 0}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Volumes in Progress</div>
        </Link>
        <Link to="/bookmarks" style={{ padding: '1.4rem', borderRadius: 16, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.82)' }}>
          <Bookmark size={18} color="var(--accent-bronze)" />
          <div className="serif" style={{ fontSize: '2.2rem', fontWeight: 500, marginTop: '0.35rem' }}>{user.stats?.bookmarkCount ?? 0}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Page Bookmarks</div>
        </Link>
      </div>

      {/* Persistent Reader Preferences */}
      <div style={{ marginTop: '1.5rem', padding: '1.8rem 2rem', borderRadius: 20, border: '1px solid var(--border-hairline)', background: 'rgba(251,249,244,0.82)' }}>
        <h2 className="serif" style={{ fontSize: '1.7rem', margin: '0 0 1.2rem', fontWeight: 500 }}>Default Reading Preferences</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-secondary)', marginBottom: '0.5rem' }}>
              Reader Theme
            </label>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {['light', 'sepia', 'dark'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`btn btn-sm ${theme === t ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setTheme(t)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {t} Mode
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-secondary)', marginBottom: '0.45rem' }}>
              Default Font Size: <strong>{fontSize}px</strong>
            </label>
            <input
              type="range"
              min={14}
              max={26}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              style={{ width: '100%', maxWidth: 320, accentColor: 'var(--accent-bronze)' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button type="button" className="btn btn-bronze btn-sm" onClick={handleSavePrefs}>
              Save Preferences
            </button>
            {savedNotice && (
              <span style={{ fontSize: '0.78rem', color: '#365032', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <Check size={14} /> Saved persistently
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
