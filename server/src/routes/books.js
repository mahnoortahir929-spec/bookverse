import express from 'express';
import { db } from '../db/database.js';
import { optionalAuth } from '../middleware/auth.js';
import { paginateChapters } from '../db/utils.js';

const router = express.Router();

const SORT_MAP = {
  featured: "CASE WHEN b.is_featured = 2 AND b.reading_availability != 'full_public_domain' THEN 0 WHEN b.reading_availability = 'full_public_domain' THEN 1 WHEN b.is_featured = 1 THEN 2 ELSE 3 END ASC, (b.rating IS NOT NULL) DESC, b.rating DESC, b.id ASC",
  title_asc: 'LOWER(b.title) ASC',
  title_desc: 'LOWER(b.title) DESC',
  author_asc: 'LOWER(b.author) ASC, LOWER(b.title) ASC',
  year_desc: '(b.publication_year IS NULL) ASC, b.publication_year DESC, LOWER(b.title) ASC',
  year_asc: '(b.publication_year IS NULL) ASC, b.publication_year ASC, LOWER(b.title) ASC',
  rating_desc: '(b.rating IS NULL) ASC, b.rating DESC, LOWER(b.title) ASC',
  pages_asc: '(b.page_count IS NULL) ASC, b.page_count ASC, LOWER(b.title) ASC',
  newest: 'b.created_at DESC, b.id DESC'
};

const BASE_SELECT = `
  SELECT b.id, b.book_uid, b.open_library_key, b.gutenberg_id, b.title, b.author,
         b.category_id, c.slug AS category_slug, c.name AS category_name, c.accent_color AS category_color,
         b.genre, b.cover_url, b.description, b.publication_year, b.language,
         b.page_count, b.rating, b.reading_availability, b.preview_text,
         b.external_read_url, b.is_featured, b.created_at, b.updated_at
  FROM books b
  JOIN categories c ON c.id = b.category_id
`;

// GET /api/books/search — Global search across title, author, category, genre
router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const availability = String(req.query.availability || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(req.query.limit, 10) || 24));
  const offset = (page - 1) * limit;

  const where = [];
  const params = [];

  if (q) {
    const like = `%${q}%`;
    where.push('(b.title LIKE ? OR b.author LIKE ? OR c.name LIKE ? OR b.genre LIKE ?)');
    params.push(like, like, like, like);
  }
  if (category && category !== 'all') {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (availability && availability !== 'all') {
    where.push('b.reading_availability = ?');
    params.push(availability);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db
    .prepare(`SELECT COUNT(*) AS c FROM books b JOIN categories c ON c.id = b.category_id ${whereSql}`)
    .get(...params).c;

  let orderSql = SORT_MAP.featured;
  let orderParams = [];
  if (q) {
    const exactLike = `${q}%`;
    const containLike = `%${q}%`;
    orderSql = `
      CASE
        WHEN LOWER(b.title) = LOWER(?) THEN 0
        WHEN b.title LIKE ? THEN 1
        WHEN b.author LIKE ? THEN 2
        WHEN b.title LIKE ? THEN 3
        WHEN c.name LIKE ? THEN 4
        WHEN b.genre LIKE ? THEN 5
        ELSE 6
      END ASC,
      (b.reading_availability = 'full_public_domain') DESC,
      (b.rating IS NOT NULL) DESC,
      b.rating DESC,
      LOWER(b.title) ASC
    `;
    orderParams = [q, exactLike, exactLike, containLike, containLike, containLike];
  }

  const books = db
    .prepare(`${BASE_SELECT} ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`)
    .all(...params, ...orderParams, limit, offset);

  // Category facets for the search query (ignoring category filter)
  let facetWhere = '';
  let facetParams = [];
  if (q) {
    const like = `%${q}%`;
    facetWhere = 'WHERE (b.title LIKE ? OR b.author LIKE ? OR c.name LIKE ? OR b.genre LIKE ?)';
    facetParams = [like, like, like, like];
  }
  const facets = db
    .prepare(`
      SELECT c.slug, c.name, COUNT(*) AS count
      FROM books b
      JOIN categories c ON c.id = b.category_id
      ${facetWhere}
      GROUP BY c.id
      ORDER BY count DESC, c.display_order ASC
    `)
    .all(...facetParams);

  return res.json({
    query: q,
    books,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    facets
  });
});

// GET /api/books — Paginated books with filtering & sorting
router.get('/', (req, res) => {
  const category = String(req.query.category || '').trim();
  const search = String(req.query.search || '').trim();
  const genre = String(req.query.genre || '').trim();
  const availability = String(req.query.availability || '').trim();
  const featured = req.query.featured === 'true' || req.query.featured === '1';
  const sortKey = SORT_MAP[req.query.sort] ? req.query.sort : 'featured';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 40));
  const offset = (page - 1) * limit;

  const where = [];
  const params = [];

  if (category && category !== 'all') {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (search) {
    const like = `%${search}%`;
    where.push('(b.title LIKE ? OR b.author LIKE ? OR b.genre LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like, like);
  }
  if (genre && genre !== 'all') {
    where.push('LOWER(b.genre) = LOWER(?)');
    params.push(genre);
  }
  if (availability && availability !== 'all') {
    where.push('b.reading_availability = ?');
    params.push(availability);
  }
  if (featured) {
    where.push('b.is_featured >= 1');
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db
    .prepare(`SELECT COUNT(*) AS c FROM books b JOIN categories c ON c.id = b.category_id ${whereSql}`)
    .get(...params).c;

  // For default featured browsing (when no availability filter is set), alternate
  // famous bestsellers and complete full-text Read Now books 1-for-1 so both are
  // immediately visible — and index 3 (the center book on load) is always Read Now!
  let books;
  if (sortKey === 'featured' && !availability) {
    if (featured && !category) {
      books = db
        .prepare(`
          WITH ranked_in_bucket_cat AS (
            SELECT b.id, b.book_uid, b.open_library_key, b.gutenberg_id, b.title, b.author,
                   b.category_id, c.slug AS category_slug, c.name AS category_name, c.accent_color AS category_color,
                   b.genre, b.cover_url, b.description, b.publication_year, b.language,
                   b.page_count, b.rating, b.reading_availability, b.preview_text,
                   b.external_read_url, b.is_featured, b.created_at, b.updated_at,
                   c.display_order,
                   CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END AS is_pd,
                   ROW_NUMBER() OVER (
                     PARTITION BY (b.reading_availability = 'full_public_domain'), b.category_id
                     ORDER BY
                       (b.is_featured = 2) DESC,
                       (b.rating IS NOT NULL) DESC,
                       b.rating DESC,
                       b.id ASC
                   ) AS cat_rn
            FROM books b
            JOIN categories c ON c.id = b.category_id
            ${whereSql}
          ),
          alternated AS (
            SELECT *,
                   ROW_NUMBER() OVER (
                     PARTITION BY is_pd
                     ORDER BY cat_rn ASC, display_order ASC
                   ) AS bucket_rn
            FROM ranked_in_bucket_cat
          )
          SELECT id, book_uid, open_library_key, gutenberg_id, title, author,
                 category_id, category_slug, category_name, category_color,
                 genre, cover_url, description, publication_year, language,
                 page_count, rating, reading_availability, preview_text,
                 external_read_url, is_featured, created_at, updated_at
          FROM alternated
          ORDER BY (bucket_rn * 2 + is_pd) ASC, is_pd ASC
          LIMIT ? OFFSET ?
        `)
        .all(...params, limit, offset);
    } else {
      books = db
        .prepare(`
          WITH bucketed AS (
            SELECT b.id, b.book_uid, b.open_library_key, b.gutenberg_id, b.title, b.author,
                   b.category_id, c.slug AS category_slug, c.name AS category_name, c.accent_color AS category_color,
                   b.genre, b.cover_url, b.description, b.publication_year, b.language,
                   b.page_count, b.rating, b.reading_availability, b.preview_text,
                   b.external_read_url, b.is_featured, b.created_at, b.updated_at,
                   CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END AS is_pd,
                   ROW_NUMBER() OVER (
                     PARTITION BY (b.reading_availability = 'full_public_domain')
                     ORDER BY
                       (b.is_featured = 2) DESC,
                       (b.is_featured = 1) DESC,
                       (b.rating IS NOT NULL) DESC,
                       b.rating DESC,
                       b.id ASC
                   ) AS bucket_rn
            FROM books b
            JOIN categories c ON c.id = b.category_id
            ${whereSql}
          )
          SELECT id, book_uid, open_library_key, gutenberg_id, title, author,
                 category_id, category_slug, category_name, category_color,
                 genre, cover_url, description, publication_year, language,
                 page_count, rating, reading_availability, preview_text,
                 external_read_url, is_featured, created_at, updated_at
          FROM bucketed
          ORDER BY (bucket_rn * 2 + is_pd) ASC, is_pd ASC
          LIMIT ? OFFSET ?
        `)
        .all(...params, limit, offset);
    }
  } else {
    books = db
      .prepare(`${BASE_SELECT} ${whereSql} ORDER BY ${SORT_MAP[sortKey]} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);
  }

  return res.json({
    books,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit))
  });
});

// GET /api/books/:id — Full metadata + authenticated user state
router.get('/:id', optionalAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid book ID.' });
  }

  const book = db.prepare(`${BASE_SELECT} WHERE b.id = ?`).get(id);
  if (!book) {
    return res.status(404).json({ error: 'Book not found.' });
  }

  const contentMeta = db
    .prepare('SELECT content_type, source_attribution, total_words FROM book_contents WHERE book_id = ?')
    .get(id);

  let inLibrary = false;
  let progress = null;
  let bookmarks = [];

  if (req.user) {
    inLibrary = Boolean(
      db.prepare('SELECT 1 FROM user_library WHERE user_id = ? AND book_id = ?').get(req.user.id, id)
    );
    progress = db
      .prepare('SELECT current_page, total_pages, progress_percent, last_read_at FROM reading_progress WHERE user_id = ? AND book_id = ?')
      .get(req.user.id, id) || null;
    bookmarks = db
      .prepare('SELECT id, page_number, note, created_at FROM bookmarks WHERE user_id = ? AND book_id = ? ORDER BY page_number ASC')
      .all(req.user.id, id);
  }

  return res.json({
    book: {
      ...book,
      content_meta: contentMeta || null,
      inLibrary,
      progress,
      bookmarks
    }
  });
});

// GET /api/books/:id/content — Paginated reading content
router.get('/:id/content', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid book ID.' });
  }

  const book = db.prepare(`${BASE_SELECT} WHERE b.id = ?`).get(id);
  if (!book) {
    return res.status(404).json({ error: 'Book not found.' });
  }

  const contentRow = db
    .prepare('SELECT content_type, source_attribution, chapters_json, total_words FROM book_contents WHERE book_id = ?')
    .get(id);

  let chapters = [];
  let contentType = book.reading_availability === 'full_public_domain' ? 'full_public_domain' : 'authorized_preview';
  let sourceAttribution = 'Open Library Catalog & Authorized Preview';
  let totalWords = 0;

  if (contentRow) {
    contentType = contentRow.content_type;
    sourceAttribution = contentRow.source_attribution;
    totalWords = contentRow.total_words;
    try {
      chapters = JSON.parse(contentRow.chapters_json);
    } catch {
      chapters = [];
    }
  }

  if (!Array.isArray(chapters) || chapters.length === 0) {
    chapters = [
      {
        title: 'Edition Overview',
        content: book.preview_text || book.description
      }
    ];
  }

  const pages = paginateChapters(chapters, 320);
  const toc = [];
  const seenChapters = new Set();
  for (const p of pages) {
    if (!seenChapters.has(p.chapterIndex)) {
      seenChapters.add(p.chapterIndex);
      toc.push({
        chapterIndex: p.chapterIndex,
        title: p.chapterTitle,
        startPage: p.pageNumber
      });
    }
  }

  return res.json({
    bookId: book.id,
    title: book.title,
    author: book.author,
    content_type: contentType,
    source_attribution: sourceAttribution,
    total_words: totalWords,
    external_read_url: book.external_read_url,
    reading_availability: book.reading_availability,
    totalPages: pages.length,
    toc,
    chapters,
    pages
  });
});

export default router;
