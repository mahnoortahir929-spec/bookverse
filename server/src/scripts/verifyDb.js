import { db } from '../db/database.js';

const total = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
const distinctTitles = db.prepare('SELECT COUNT(DISTINCT normalized_title) AS c FROM books').get().c;
const pd = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
const withRating = db.prepare('SELECT COUNT(*) AS c FROM books WHERE rating IS NOT NULL').get().c;
const missingCover = db.prepare("SELECT COUNT(*) AS c FROM books WHERE cover_url IS NULL OR TRIM(cover_url) = ''").get().c;
const contents = db.prepare('SELECT COUNT(*) AS c FROM book_contents').get().c;
const perCat = db
  .prepare(`
    SELECT c.name, c.slug, COUNT(b.id) AS total,
           SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS pd
    FROM categories c
    LEFT JOIN books b ON b.category_id = c.id
    GROUP BY c.id
    ORDER BY c.display_order
  `)
  .all();

console.log('BookVerse Database Report');
console.log('-------------------------');
for (const row of perCat) {
  console.log(`${row.name.padEnd(20)} ${String(row.total).padStart(3)} books  (${row.pd} PD full-text)`);
}
console.log('-------------------------');
console.log(`Total books:       ${total}`);
console.log(`Distinct titles:   ${distinctTitles}`);
console.log(`Book contents:     ${contents}`);
console.log(`Full PD books:     ${pd}`);
console.log(`Sourced ratings:   ${withRating} (others remain NULL)`);
console.log(`Missing covers:    ${missingCover}`);

if (total !== 1000 || distinctTitles !== 1000 || missingCover !== 0 || !perCat.every((r) => r.total === 100)) {
  process.exit(1);
}
console.log('STATUS: OK');
