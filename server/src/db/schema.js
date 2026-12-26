export function applySchema(db, { isVercel = false } = {}) {
  if (!isVercel) {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      display_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_uid TEXT UNIQUE NOT NULL,
      open_library_key TEXT,
      gutenberg_id INTEGER,
      title TEXT NOT NULL,
      normalized_title TEXT UNIQUE NOT NULL,
      author TEXT NOT NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      genre TEXT NOT NULL,
      cover_url TEXT NOT NULL,
      description TEXT NOT NULL,
      publication_year INTEGER,
      language TEXT NOT NULL DEFAULT 'English',
      page_count INTEGER,
      rating REAL,
      reading_availability TEXT NOT NULL,
      preview_text TEXT,
      external_read_url TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS book_contents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER UNIQUE NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      content_type TEXT NOT NULL,
      source_attribution TEXT NOT NULL,
      chapters_json TEXT NOT NULL,
      total_words INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      preferences_json TEXT NOT NULL DEFAULT '{"fontSize":18,"theme":"light","lineHeight":1.8}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      added_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, book_id)
    );

    CREATE TABLE IF NOT EXISTS reading_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      current_page INTEGER NOT NULL DEFAULT 1,
      total_pages INTEGER NOT NULL DEFAULT 1,
      progress_percent REAL NOT NULL DEFAULT 0,
      last_read_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, book_id)
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      page_number INTEGER NOT NULL DEFAULT 1,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, book_id, page_number)
    );

    CREATE INDEX IF NOT EXISTS idx_books_category ON books(category_id);
    CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
    CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);
    CREATE INDEX IF NOT EXISTS idx_books_genre ON books(genre);
    CREATE INDEX IF NOT EXISTS idx_books_year ON books(publication_year);
    CREATE INDEX IF NOT EXISTS idx_books_rating ON books(rating);
    CREATE INDEX IF NOT EXISTS idx_books_availability ON books(reading_availability);
    CREATE INDEX IF NOT EXISTS idx_books_featured ON books(is_featured);
    CREATE INDEX IF NOT EXISTS idx_progress_user_last ON reading_progress(user_id, last_read_at DESC);
    CREATE INDEX IF NOT EXISTS idx_library_user_added ON user_library(user_id, added_at DESC);
    CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id, created_at DESC);
  `);
}
