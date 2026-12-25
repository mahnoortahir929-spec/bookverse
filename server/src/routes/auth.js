import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { requireAuth, signToken, safeParseJson } from '../middleware/auth.js';

const router = express.Router();

function formatUser(row) {
  const libraryCount = db.prepare('SELECT COUNT(*) AS c FROM user_library WHERE user_id = ?').get(row.id).c;
  const bookmarkCount = db.prepare('SELECT COUNT(*) AS c FROM bookmarks WHERE user_id = ?').get(row.id).c;
  const readingCount = db.prepare('SELECT COUNT(*) AS c FROM reading_progress WHERE user_id = ?').get(row.id).c;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    preferences: safeParseJson(row.preferences_json, { fontSize: 18, theme: 'light', lineHeight: 1.85 }),
    createdAt: row.created_at,
    stats: {
      libraryCount,
      bookmarkCount,
      readingCount
    }
  };
}

router.post('/register', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const hash = await bcrypt.hash(password, 10);
    const defaultPrefs = JSON.stringify({ fontSize: 18, theme: 'light', lineHeight: 1.85 });
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role, preferences_json) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, hash, 'user', defaultPrefs);

    const row = db.prepare('SELECT id, name, email, role, preferences_json, created_at FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
    const token = signToken(row);
    return res.status(201).json({ token, user: formatUser(row) });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unable to register account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row) return res.status(401).json({ error: 'Invalid email or password.' });

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

    const token = signToken(row);
    return res.json({ token, user: formatUser(row) });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unable to sign in.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, name, email, role, preferences_json, created_at FROM users WHERE id = ?').get(req.user.id);
  return res.json({ user: formatUser(row) });
});

router.patch('/preferences', requireAuth, (req, res) => {
  const current = req.user.preferences || { fontSize: 18, theme: 'light', lineHeight: 1.85 };
  const fontSize = req.body?.fontSize !== undefined ? Math.min(28, Math.max(14, Number(req.body.fontSize) || 18)) : current.fontSize;
  const theme = ['light', 'sepia', 'dark'].includes(req.body?.theme) ? req.body.theme : current.theme;
  const lineHeight = req.body?.lineHeight !== undefined ? Math.min(2.2, Math.max(1.4, Number(req.body.lineHeight) || 1.85)) : current.lineHeight;
  const next = { fontSize, theme, lineHeight };

  db.prepare('UPDATE users SET preferences_json = ? WHERE id = ?').run(JSON.stringify(next), req.user.id);
  return res.json({ preferences: next });
});

export default router;
