import React, { useState } from 'react';
import { X, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, authModalReason, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (demoEmail, demoPass) => {
    setError('');
    setBusy(true);
    try {
      await login(demoEmail, demoPass);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bv-modal-backdrop" onClick={() => setAuthModalOpen(false)}>
      <div className="bv-modal-card" style={{ maxWidth: 460, padding: 'clamp(1.4rem, 5vw, 2.25rem)' }} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="icon-btn bv-modal-close" onClick={() => setAuthModalOpen(false)} aria-label="Close">
          <X size={17} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div className="bv-logo-mark" style={{ margin: '0 auto 0.75rem', width: 38, height: 38 }}>
            <BookOpen size={18} />
          </div>
          <h2 className="serif" style={{ fontSize: '2rem', margin: 0, fontWeight: 500 }}>
            {mode === 'login' ? 'Welcome back' : 'Join BookVerse'}
          </h2>
          {authModalReason && (
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', margin: '0.4rem 0 0' }}>
              {authModalReason}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', background: 'var(--bg-warm)', padding: 4, borderRadius: 999, marginBottom: '1.25rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ flex: 1 }}
            onClick={() => { setMode('login'); setError(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ flex: 1 }}
            onClick={() => { setMode('register'); setError(''); }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-secondary)', marginBottom: '0.3rem' }}>Full Name</label>
              <input id="auth-name" name="name" autoComplete="name" className="bv-input" style={{ width: '100%' }} value={name} onChange={(e) => setName(e.target.value)} required placeholder="Clara Bennett" />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-secondary)', marginBottom: '0.3rem' }}>Email Address</label>
            <input id="auth-email" name="email" type="email" autoComplete="email" className="bv-input" style={{ width: '100%' }} value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="auth-password" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-secondary)', marginBottom: '0.3rem' }}>Password</label>
            <input id="auth-password" name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} className="bv-input" style={{ width: '100%' }} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" />
          </div>

          {error && (
            <div style={{ fontSize: '0.8rem', color: '#7c2d2a', background: 'rgba(124,45,42,0.08)', padding: '0.55rem 0.75rem', borderRadius: 8 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={busy} style={{ width: '100%', marginTop: '0.25rem' }}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '1.4rem', paddingTop: '1.1rem', borderTop: '1px solid var(--border-hairline)' }}>
          <p style={{ margin: '0 0 0.6rem', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-muted)', textAlign: 'center' }}>
            Quick Access Demo Accounts
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={() => quickLogin('reader@bookverse.app', 'Reader123!')}
            >
              Demo Reader
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={() => quickLogin('admin@bookverse.app', 'Admin123!')}
            >
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
