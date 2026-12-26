import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initSchema, db } from './db/database.js';

import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import bookRoutes from './routes/books.js';
import libraryRoutes from './routes/library.js';
import progressRoutes from './routes/progress.js';
import bookmarkRoutes from './routes/bookmarks.js';
import adminRoutes from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initSchema();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const isVercel = Boolean(process.env.VERCEL);
const uploadsDir = path.resolve(__dirname, '../uploads');
if (!isVercel) {
  fs.mkdirSync(path.join(uploadsDir, 'covers'), { recursive: true });
}
app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

app.get('/api/health', (_req, res) => {
  const totalBooks = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const totalCategories = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  res.json({ status: 'ok', totalBooks, totalCategories, timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/admin', adminRoutes);

// Serve built React frontend in production
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler (including multer upload errors)
app.use((err, _req, res, _next) => {
  console.error('[api error]', err.message);
  res.status(err.status || 400).json({ error: err.message || 'Internal server error' });
});

const isDirectRun = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  app.listen(PORT, '0.0.0.0', () => {
    const totalBooks = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
    console.log(`BookVerse API running on http://0.0.0.0:${PORT} (${totalBooks} books indexed)`);
  });
}

export default app;
