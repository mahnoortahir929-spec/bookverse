import express from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const items = db
    .prepare(`
      SELECT b.id, b.book_uid, b.title, b.author, b.cover_url, b.genre,
             b.publication_year, b.page_count, b.rating, b.reading_availability,
             b.description, b.external_read_url, b.language,
             c.slug AS category_slug, c.name AS category_name, c.accent_color AS category_color,
             ul.added_at,
             rp.current_page, rp.total_pages, rp.progress_percent, rp.last_read_at
      FROM user_library ul
      JOIN books b ON b.id = ul.book_id
      JOIN categories c ON c.id = b.category_id
      LEFT JOIN reading_progress rp ON rp.user_id = ul.user_id AND rp.book_id = b.id
      WHERE ul.user_id = ?
      ORDER BY ul.added_at DESC
    `)
    .all(req.user.id);

  res.json({ books: items, ids: items.map((i) => i.id) });
});

router.post('/:bookId', (req, res) => {
  const bookId = parseInt(req.params.bookId, 10);
  if (!Number.isInteger(bookId)) return res.status(400).json({ error: 'Invalid book ID.' });

  const exists = db.prepare('SELECT id FROM books WHERE id = ?').get(bookId);
  if (!exists) return res.status(404).json({ error: 'Book not found.' });

  db.prepare('INSERT OR IGNORE INTO user_library (user_id, book_id) VALUES (?, ?)').run(req.user.id, bookId);
  res.status(201).json({ saved: true, bookId });
});

router.delete('/:bookId', (req, res) => {
  const bookId = parseInt(req.params.bookId, 10);
  if (!Number.isInteger(bookId)) return res.status(400).json({ error: 'Invalid book ID.' });

  db.prepare('DELETE FROM user_library WHERE user_id = ? AND book_id = ?').run(req.user.id, bookId);
  res.json({ removed: true, bookId });
});

export default router;
