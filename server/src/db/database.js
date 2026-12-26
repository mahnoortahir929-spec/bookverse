import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applySchema } from './schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isVercel = Boolean(process.env.VERCEL);

const bundledCandidates = [
  path.resolve(__dirname, '../../data/bookverse.db'),
  path.join(process.cwd(), 'server', 'data', 'bookverse.db')
];
const bundledPath = bundledCandidates.find((p) => fs.existsSync(p)) || bundledCandidates[0];

let activeDbPath = bundledPath;
if (isVercel) {
  const tmpPath = '/tmp/bookverse.db';
  if (!fs.existsSync(tmpPath) && fs.existsSync(bundledPath)) {
    fs.copyFileSync(bundledPath, tmpPath);
  }
  activeDbPath = tmpPath;
} else {
  fs.mkdirSync(path.dirname(activeDbPath), { recursive: true });
}

export const DB_PATH = activeDbPath;
export const db = new DatabaseSync(DB_PATH);

export function initSchema() {
  applySchema(db, { isVercel });
}

initSchema();
