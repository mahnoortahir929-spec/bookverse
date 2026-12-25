import express from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const bookId = req.query.bookId ? parseInt(req.query.bookId, 10) : null;
  const where = bookId ? 'WHERE bm.user_id = ? AND bm.book_id = ?' : 'WHERE bm.user_id = ?';
  const params = bookId ? [req.user.id, bookId] : [req.user.id];

  const bookmarks = db
    .prepare(`
      SELECT bm.id, bm.book_id, bm.page_number, bm.note, bm.created_at,
             b.title, b.author, b.cover_url, b.reading_availability, b.genre,
             c.slug AS category_slug, c.name AS category_name, c.accent_color AS category_color
      FROM bookmarks bm
      JOIN books b ON b.id = bm.book_id
      JOIN categories c ON c.id = b.category_id
      ${where}
      ORDER BY bm.created_at DESC
    `)
    .all(...params);

  res.json({ bookmarks });
});

router.post('/', (req, res) => {
  const bookId = parseInt(req.body?.bookId, 10);
  const pageNumber = Math.max(1, parseInt(req.body?.pageNumber, 10) || 1);
  const note = String(req.body?.note || '').trim().slice(0, 500);

  if (!Number.isInteger(bookId)) return res.status(400).json({ error: 'Valid bookId is required.' });
  const book = db.prepare('SELECT id FROM books WHERE id = ?').get(bookId);
  if (!book) return res.status(404).json({ error: 'Book not found.' });

  db.prepare(`
    INSERT INTO bookmarks (user_id, book_id, page_number, note, created_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, book_id, page_number) DO UPDATE SET
      note = excluded.note,
      created_at = CURRENT_TIMESTAMP
  `).run(req.user.id, bookId, pageNumber, note);

  const saved = db
    .prepare('SELECT id, book_id, page_number, note, created_at FROM bookmarks WHERE user_id = ? AND book_id = ? AND page_number = ?')
    .get(req.user.id, bookId, pageNumber);

  res.status(201).json({ bookmark: saved });
});

router.delete('/by-book/:bookId/:pageNumber', (req, res) => {
  const bookId = parseInt(req.params.bookId, 10);
  const pageNumber = parseInt(req.params.pageNumber, 10);
  if (!Number.isInteger(bookId) || !Number.isInteger(pageNumber)) {
    return res.status(400).json({ error: 'Invalid parameters.' });
  }
  db.prepare('DELETE FROM bookmarks WHERE user_id = ? AND book_id = ? AND page_number = ?').run(req.user.id, bookId, pageNumber);
  res.json({ deleted: true });
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid bookmark ID.' });

  db.prepare('DELETE FROM bookmarks WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ deleted: true, id });
});

export default router;
