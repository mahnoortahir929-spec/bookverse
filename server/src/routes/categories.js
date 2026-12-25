import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

router.get('/', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT c.id, c.slug, c.name, c.description, c.accent_color, c.display_order,
             COUNT(b.id) AS book_count,
             SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS public_domain_count
      FROM categories c
      LEFT JOIN books b ON b.category_id = c.id
      GROUP BY c.id
      ORDER BY c.display_order ASC
    `)
    .all();

  const coverStmt = db.prepare(`
    SELECT id, title, cover_url
    FROM books
    WHERE category_id = ?
    ORDER BY is_featured DESC, (reading_availability = 'full_public_domain') DESC, id ASC
    LIMIT 3
  `);

  const categories = rows.map((row) => ({
    ...row,
    sample_covers: coverStmt.all(row.id)
  }));

  res.json({ categories });
});

router.get('/:slug', (req, res) => {
  const cat = db
    .prepare(`
      SELECT c.id, c.slug, c.name, c.description, c.accent_color, c.display_order,
             COUNT(b.id) AS book_count,
             SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS public_domain_count
      FROM categories c
      LEFT JOIN books b ON b.category_id = c.id
      WHERE c.slug = ?
      GROUP BY c.id
    `)
    .get(req.params.slug);

  if (!cat) {
    return res.status(404).json({ error: 'Category not found.' });
  }

  const genres = db
    .prepare('SELECT genre, COUNT(*) AS count FROM books WHERE category_id = ? GROUP BY genre ORDER BY count DESC, genre ASC')
    .all(cat.id);

  return res.json({ category: cat, genres });
});

export default router;
