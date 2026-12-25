import express from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const items = db
    .prepare(`
      SELECT rp.book_id, rp.current_page, rp.total_pages, rp.progress_percent, rp.last_read_at,
             b.title, b.author, b.cover_url, b.reading_availability, b.genre,
             c.slug AS category_slug, c.name AS category_name, c.accent_color AS category_color
      FROM reading_progress rp
      JOIN books b ON b.id = rp.book_id
      JOIN categories c ON c.id = b.category_id
      WHERE rp.user_id = ?
      ORDER BY rp.last_read_at DESC
    `)
    .all(req.user.id);

  res.json({ progress: items });
});

router.put('/:bookId', (req, res) => {
  const bookId = parseInt(req.params.bookId, 10);
  if (!Number.isInteger(bookId)) return res.status(400).json({ error: 'Invalid book ID.' });

  const book = db.prepare('SELECT id FROM books WHERE id = ?').get(bookId);
  if (!book) return res.status(404).json({ error: 'Book not found.' });

  const totalPages = Math.max(1, parseInt(req.body?.totalPages, 10) || 1);
  const currentPage = Math.min(totalPages, Math.max(1, parseInt(req.body?.currentPage, 10) || 1));
  const progressPercent = Math.round((currentPage / totalPages) * 1000) / 10;

  db.prepare(`
    INSERT INTO reading_progress (user_id, book_id, current_page, total_pages, progress_percent, last_read_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, book_id) DO UPDATE SET
      current_page = excluded.current_page,
      total_pages = excluded.total_pages,
      progress_percent = excluded.progress_percent,
      last_read_at = CURRENT_TIMESTAMP
  `).run(req.user.id, bookId, currentPage, totalPages, progressPercent);

  res.json({
    progress: {
      book_id: bookId,
      current_page: currentPage,
      total_pages: totalPages,
      progress_percent: progressPercent
    }
  });
});

export default router;
