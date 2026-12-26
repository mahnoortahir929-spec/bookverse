import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from '../db/database.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { normalizeTitle, countWords } from '../db/utils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isVercel = Boolean(process.env.VERCEL);
const UPLOAD_DIR = path.resolve(__dirname, '../../uploads/covers');

if (!isVercel) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = isVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
        const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
        cb(null, unique);
      }
    });

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WebP, or GIF image files are allowed.'));
    }
    return cb(null, true);
  }
});

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', (_req, res) => {
  const totalBooks = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const publicDomainCount = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
  const lendingCount = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'open_library_lending'").get().c;
  const previewCount = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'authorized_preview'").get().c;
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const totalBookmarks = db.prepare('SELECT COUNT(*) AS c FROM bookmarks').get().c;

  const categories = db
    .prepare(`
      SELECT c.id, c.slug, c.name, c.accent_color,
             COUNT(b.id) AS count,
             SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS pd_count
      FROM categories c
      LEFT JOIN books b ON b.category_id = c.id
      GROUP BY c.id
      ORDER BY c.display_order ASC
    `)
    .all();

  res.json({
    totalBooks,
    publicDomainCount,
    lendingCount,
    previewCount,
    totalUsers,
    totalBookmarks,
    categories
  });
});

router.post('/upload-cover', upload.single('cover'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No cover image file uploaded.' });
  }
  if (isVercel && req.file.buffer) {
    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    return res.status(201).json({
      coverUrl: dataUrl,
      filename: req.file.originalname || 'cover'
    });
  }
  return res.status(201).json({
    coverUrl: `/uploads/covers/${req.file.filename}`,
    filename: req.file.filename
  });
});

router.post('/books', (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const author = String(req.body?.author || '').trim();
    const categoryId = parseInt(req.body?.category_id, 10);
    const genre = String(req.body?.genre || 'General').trim();
    const coverUrl = String(req.body?.cover_url || '').trim();
    const description = String(req.body?.description || '').trim();
    const publicationYear = req.body?.publication_year ? parseInt(req.body.publication_year, 10) : null;
    const language = String(req.body?.language || 'English').trim();
    const pageCount = req.body?.page_count ? parseInt(req.body.page_count, 10) : 250;
    const ratingRaw = req.body?.rating !== '' && req.body?.rating !== null && req.body?.rating !== undefined ? Number(req.body.rating) : null;
    const rating = ratingRaw !== null && Number.isFinite(ratingRaw) && ratingRaw > 0 && ratingRaw <= 5 ? Math.round(ratingRaw * 100) / 100 : null;
    const readingAvailability = ['full_public_domain', 'open_library_lending', 'authorized_preview'].includes(req.body?.reading_availability)
      ? req.body.reading_availability
      : 'authorized_preview';
    const previewText = String(req.body?.preview_text || description).trim();
    const externalReadUrl = req.body?.external_read_url ? String(req.body.external_read_url).trim() : null;
    const isFeatured = req.body?.is_featured ? 1 : 0;

    if (!title || !author || !Number.isInteger(categoryId) || !description) {
      return res.status(400).json({ error: 'Title, author, category, and description are required.' });
    }
    if (!coverUrl) {
      return res.status(400).json({ error: 'Cover image URL or uploaded cover is required.' });
    }
    const cat = db.prepare('SELECT id, name FROM categories WHERE id = ?').get(categoryId);
    if (!cat) return res.status(400).json({ error: 'Selected category does not exist.' });

    const norm = normalizeTitle(title);
    const dup = db.prepare('SELECT id FROM books WHERE normalized_title = ?').get(norm);
    if (dup) {
      return res.status(409).json({ error: 'A book with this title already exists in the catalog.' });
    }

    const bookUid = `BV-ADM-${Date.now()}-${Math.round(Math.random() * 1000)}`;
    const info = db
      .prepare(`
        INSERT INTO books (
          book_uid, title, normalized_title, author, category_id, genre, cover_url,
          description, publication_year, language, page_count, rating,
          reading_availability, preview_text, external_read_url, is_featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        bookUid,
        title,
        norm,
        author,
        categoryId,
        genre,
        coverUrl,
        description,
        Number.isInteger(publicationYear) ? publicationYear : null,
        language,
        Number.isInteger(pageCount) ? pageCount : 250,
        rating,
        readingAvailability,
        previewText,
        externalReadUrl,
        isFeatured
      );

    const bookId = Number(info.lastInsertRowid);
    const initialChapters = Array.isArray(req.body?.chapters) && req.body.chapters.length > 0
      ? req.body.chapters
      : [{ title: readingAvailability === 'full_public_domain' ? 'Chapter 1' : 'Authorized Preview', content: previewText || description }];
    const totalWords = initialChapters.reduce((sum, ch) => sum + countWords(ch.content), 0);

    db.prepare(`
      INSERT INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      bookId,
      readingAvailability === 'full_public_domain' ? 'full_public_domain' : 'authorized_preview',
      'BookVerse Curated Catalog',
      JSON.stringify(initialChapters),
      totalWords
    );

    const created = db
      .prepare(`SELECT b.*, c.slug AS category_slug, c.name AS category_name FROM books b JOIN categories c ON c.id = b.category_id WHERE b.id = ?`)
      .get(bookId);

    return res.status(201).json({ book: created });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unable to create book.' });
  }
});

router.put('/books/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid book ID.' });

    const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Book not found.' });

    const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const norm = normalizeTitle(title);
    if (norm !== existing.normalized_title) {
      const dup = db.prepare('SELECT id FROM books WHERE normalized_title = ? AND id != ?').get(norm, id);
      if (dup) return res.status(409).json({ error: 'Another book already uses this title.' });
    }

    const author = req.body?.author !== undefined ? String(req.body.author).trim() : existing.author;
    const categoryId = req.body?.category_id !== undefined ? parseInt(req.body.category_id, 10) : existing.category_id;
    const genre = req.body?.genre !== undefined ? String(req.body.genre).trim() : existing.genre;
    const coverUrl = req.body?.cover_url !== undefined ? String(req.body.cover_url).trim() : existing.cover_url;
    const description = req.body?.description !== undefined ? String(req.body.description).trim() : existing.description;
    const publicationYear = req.body?.publication_year === '' || req.body?.publication_year === null
      ? null
      : req.body?.publication_year !== undefined
        ? parseInt(req.body.publication_year, 10)
        : existing.publication_year;
    const language = req.body?.language !== undefined ? String(req.body.language).trim() : existing.language;
    const pageCount = req.body?.page_count !== undefined ? parseInt(req.body.page_count, 10) || existing.page_count : existing.page_count;
    let rating = existing.rating;
    if (req.body?.rating !== undefined) {
      if (req.body.rating === '' || req.body.rating === null) {
        rating = null;
      } else {
        const parsed = Number(req.body.rating);
        rating = Number.isFinite(parsed) && parsed > 0 && parsed <= 5 ? Math.round(parsed * 100) / 100 : null;
      }
    }
    const readingAvailability = ['full_public_domain', 'open_library_lending', 'authorized_preview'].includes(req.body?.reading_availability)
      ? req.body.reading_availability
      : existing.reading_availability;
    const previewText = req.body?.preview_text !== undefined ? String(req.body.preview_text).trim() : existing.preview_text;
    const externalReadUrl = req.body?.external_read_url !== undefined ? (String(req.body.external_read_url).trim() || null) : existing.external_read_url;
    const isFeatured = req.body?.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured;

    db.prepare(`
      UPDATE books SET
        title = ?, normalized_title = ?, author = ?, category_id = ?, genre = ?,
        cover_url = ?, description = ?, publication_year = ?, language = ?,
        page_count = ?, rating = ?, reading_availability = ?, preview_text = ?,
        external_read_url = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title, norm, author, categoryId, genre, coverUrl, description,
      publicationYear, language, pageCount, rating, readingAvailability,
      previewText, externalReadUrl, isFeatured, id
    );

    const updated = db
      .prepare('SELECT b.*, c.slug AS category_slug, c.name AS category_name FROM books b JOIN categories c ON c.id = b.category_id WHERE b.id = ?')
      .get(id);

    return res.json({ book: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unable to update book.' });
  }
});

router.put('/books/:id/content', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid book ID.' });

  const book = db.prepare('SELECT id, reading_availability FROM books WHERE id = ?').get(id);
  if (!book) return res.status(404).json({ error: 'Book not found.' });

  const chapters = Array.isArray(req.body?.chapters)
    ? req.body.chapters
        .map((ch, idx) => ({
          title: String(ch?.title || `Section ${idx + 1}`).trim(),
          content: String(ch?.content || '').trim()
        }))
        .filter((ch) => ch.content.length > 0)
    : [];

  if (chapters.length === 0) {
    return res.status(400).json({ error: 'At least one non-empty chapter or preview section is required.' });
  }

  const contentType = ['full_public_domain', 'authorized_preview'].includes(req.body?.content_type)
    ? req.body.content_type
    : book.reading_availability === 'full_public_domain'
      ? 'full_public_domain'
      : 'authorized_preview';
  const sourceAttribution = String(req.body?.source_attribution || 'BookVerse Curated Edition').trim();
  const totalWords = chapters.reduce((sum, ch) => sum + countWords(ch.content), 0);

  db.prepare(`
    INSERT INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(book_id) DO UPDATE SET
      content_type = excluded.content_type,
      source_attribution = excluded.source_attribution,
      chapters_json = excluded.chapters_json,
      total_words = excluded.total_words
  `).run(id, contentType, sourceAttribution, JSON.stringify(chapters), totalWords);

  return res.json({ updated: true, bookId: id, totalWords, chapterCount: chapters.length });
});

router.delete('/books/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid book ID.' });

  const existing = db.prepare('SELECT id, title FROM books WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Book not found.' });

  db.prepare('DELETE FROM books WHERE id = ?').run(id);
  res.json({ deleted: true, id, title: existing.title });
});

export default router;
