import { db, initSchema } from '../db/database.js';
import { normalizeTitle, countWords } from '../db/utils.js';
import { FAMOUS_BOOKS_BY_CATEGORY } from './famousBooksData.js';

const USER_AGENT = 'BookVerse-Digital-Library/1.0 (https://github.com/bookverse-library)';
const TARGET_PER_CATEGORY = 100;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJsonWithRetry(url, retries = 2, timeout = 14000) {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(timeout)
      });
      if (!res.ok) {
        if (res.status >= 500 || res.status === 429) {
          await sleep(1000 * (i + 1));
          continue;
        }
        return null;
      }
      return await res.json();
    } catch {
      if (i < retries) await sleep(900 * (i + 1));
    }
  }
  return null;
}

function pickBestDoc(docs, targetTitle, targetAuthor) {
  if (!Array.isArray(docs) || docs.length === 0) return null;
  const normTarget = normalizeTitle(targetTitle);
  const lastAuthor = targetAuthor.split(/\s+/).slice(-1)[0].toLowerCase();

  const withCover = docs.filter((d) => Number.isInteger(Number(d.cover_i)) && Number(d.cover_i) > 0);
  if (withCover.length === 0) return null;

  const scored = withCover.map((d) => {
    let score = 0;
    const nt = normalizeTitle(d.title || '');
    if (nt === normTarget) score += 100;
    else if (nt.includes(normTarget) || normTarget.includes(nt)) score += 45;
    const authors = Array.isArray(d.author_name) ? d.author_name.join(' ').toLowerCase() : '';
    if (authors.includes(lastAuthor)) score += 40;
    if (typeof d.ratings_average === 'number' && d.ratings_average > 0) score += 12;
    if (d.ebook_access === 'borrowable' || d.ebook_access === 'public') score += 5;
    return { doc: d, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].doc;
}

function buildPreviewChapters(doc, entry, categoryName, availability) {
  const firstSentence =
    typeof doc.first_sentence === 'string'
      ? doc.first_sentence
      : Array.isArray(doc.first_sentence) && typeof doc.first_sentence[0] === 'string'
        ? doc.first_sentence[0]
        : null;

  const availabilityNote =
    availability === 'open_library_lending'
      ? 'This edition is listed with digital lending or public access through Open Library. Use the official Open Library link below to borrow or inspect the complete authorized edition.'
      : 'This bestselling title is protected under copyright. BookVerse presents verified catalog details, authorized excerpt metadata, and an official Open Library edition link without reproducing copyrighted chapters.';

  const chapters = [
    {
      title: 'About This Edition',
      content: [
        `${entry.title} — by ${entry.author} (${entry.year}).`,
        entry.description,
        `Collection: ${categoryName}  •  Genre: ${entry.genre}${doc.number_of_pages_median ? `  •  Approx. ${doc.number_of_pages_median} pages` : ''}.`,
        availabilityNote
      ].join('\n\n')
    }
  ];

  if (firstSentence && firstSentence.trim().length > 10) {
    chapters.push({
      title: 'Authorized Opening Excerpt',
      content: `“${firstSentence.replace(/\s+/g, ' ').trim()}”\n\nOpening line sourced from the Open Library bibliographic catalog.`
    });
  }

  chapters.push({
    title: 'Where to Read the Complete Book',
    content: `Explore full editions, borrowing availability, and library options for ${entry.title} at Open Library:\n\nhttps://openlibrary.org${doc.key}\n\nBookVerse respects copyright law by providing full in-app text for public-domain classics and verified previews for copyrighted bestsellers.`
  });

  return chapters;
}

async function main() {
  console.log('=== Upgrading BookVerse with Famous & Popular Books ===');
  initSchema();

  const categories = db.prepare('SELECT id, slug, name FROM categories ORDER BY display_order').all();
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  const insertBook = db.prepare(`
    INSERT INTO books (
      book_uid, open_library_key, gutenberg_id, title, normalized_title, author,
      category_id, genre, cover_url, description, publication_year, language,
      page_count, rating, reading_availability, preview_text, external_read_url, is_featured
    ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 'English', ?, ?, ?, ?, ?, 2)
  `);

  const insertContent = db.prepare(`
    INSERT OR REPLACE INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
    VALUES (?, 'authorized_preview', 'Open Library Catalog & Authorized Preview', ?, ?)
  `);

  const upgradeExisting = db.prepare(`
    UPDATE books SET
      is_featured = 2,
      genre = ?,
      description = ?,
      publication_year = COALESCE(publication_year, ?),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  let totalAdded = 0;
  let totalUpgraded = 0;
  let totalMissed = 0;

  for (const [slug, list] of Object.entries(FAMOUS_BOOKS_BY_CATEGORY)) {
    const cat = catBySlug[slug];
    if (!cat) continue;
    console.log(`\n[${cat.name}] Processing ${list.length} iconic titles...`);

    const BATCH = 4;
    for (let i = 0; i < list.length; i += BATCH) {
      const batch = list.slice(i, i + BATCH);
      await Promise.all(
        batch.map(async (entry) => {
          const norm = normalizeTitle(entry.title);
          const existing = db.prepare('SELECT id, category_id, title, reading_availability FROM books WHERE normalized_title = ?').get(norm);
          if (existing) {
            if (existing.category_id === cat.id) {
              upgradeExisting.run(entry.genre, entry.description, entry.year, existing.id);
              totalUpgraded++;
              console.log(`  [~] upgraded existing: "${existing.title}"`);
            } else {
              console.log(`  [=] already in another category: "${existing.title}"`);
            }
            return;
          }

          const lastName = entry.author.split(/\s+/).slice(-1)[0];
          const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(entry.title)}&author=${encodeURIComponent(lastName)}&limit=6&fields=key,title,author_name,cover_i,first_publish_year,number_of_pages_median,ratings_average,subject,language,first_sentence,ebook_access,public_scan_b,ia`;
          let data = await fetchJsonWithRetry(url);
          let doc = pickBestDoc(data?.docs, entry.title, entry.author);

          // Fallback query without author restriction if needed
          if (!doc) {
            const fallbackUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(`${entry.title} ${lastName}`)}&limit=6&fields=key,title,author_name,cover_i,first_publish_year,number_of_pages_median,ratings_average,subject,language,first_sentence,ebook_access,public_scan_b,ia`;
            data = await fetchJsonWithRetry(fallbackUrl);
            doc = pickBestDoc(data?.docs, entry.title, entry.author);
          }

          if (!doc) {
            totalMissed++;
            console.warn(`  [!] no Open Library cover match: "${entry.title}" (${entry.author})`);
            return;
          }

          // Re-check uniqueness before insert
          const dupCheck = db.prepare('SELECT id FROM books WHERE normalized_title = ?').get(norm);
          if (dupCheck) return;

          const coverUrl = `https://covers.openlibrary.org/b/id/${Number(doc.cover_i)}-L.jpg`;
          const rating =
            typeof doc.ratings_average === 'number' && doc.ratings_average > 0
              ? Math.round(doc.ratings_average * 100) / 100
              : null;
          const pageCount =
            Number.isInteger(doc.number_of_pages_median) && doc.number_of_pages_median >= 40 && doc.number_of_pages_median <= 2000
              ? doc.number_of_pages_median
              : 320;
          const availability =
            doc.ebook_access === 'borrowable' || doc.ebook_access === 'public' || doc.public_scan_b === true
              ? 'open_library_lending'
              : 'authorized_preview';
          const chapters = buildPreviewChapters(doc, entry, cat.name, availability);
          const totalWords = chapters.reduce((s, ch) => s + countWords(ch.content), 0);
          const externalUrl = `https://openlibrary.org${doc.key}`;
          const olId = String(doc.key).replace('/works/', '');
          const bookUid = `BV-FAM-${slug.slice(0, 3).toUpperCase()}-${olId}-${Math.floor(Math.random() * 99)}`;

          try {
            const info = insertBook.run(
              bookUid,
              doc.key,
              entry.title,
              norm,
              entry.author,
              cat.id,
              entry.genre,
              coverUrl,
              entry.description,
              entry.year || doc.first_publish_year || null,
              pageCount,
              rating,
              availability,
              chapters[0].content,
              externalUrl
            );
            insertContent.run(Number(info.lastInsertRowid), JSON.stringify(chapters), totalWords);
            totalAdded++;
            console.log(`  [+] added "${entry.title}" — ${entry.author} (rating:${rating ?? 'null'})`);
          } catch (err) {
            console.warn(`  [skip] ${entry.title}: ${err.message}`);
          }
        })
      );
      await sleep(220);
    }

    // Trim this category back to EXACTLY 100 books by removing least-popular/non-English filler
    const currentCount = db.prepare('SELECT COUNT(*) AS c FROM books WHERE category_id = ?').get(cat.id).c;
    const excess = currentCount - TARGET_PER_CATEGORY;
    if (excess > 0) {
      const removable = db
        .prepare(`
          SELECT b.id, b.title
          FROM books b
          WHERE b.category_id = ?
            AND b.reading_availability != 'full_public_domain'
            AND b.is_featured < 2
            AND NOT EXISTS (SELECT 1 FROM user_library ul WHERE ul.book_id = b.id)
            AND NOT EXISTS (SELECT 1 FROM reading_progress rp WHERE rp.book_id = b.id)
            AND NOT EXISTS (SELECT 1 FROM bookmarks bm WHERE bm.book_id = b.id)
          ORDER BY
            (b.title GLOB '*[^ -~]*') DESC,
            b.is_featured ASC,
            (b.rating IS NULL) DESC,
            b.id DESC
          LIMIT ?
        `)
        .all(cat.id, excess);

      const delStmt = db.prepare('DELETE FROM books WHERE id = ?');
      for (const r of removable) {
        delStmt.run(r.id);
      }
      console.log(`  [-] trimmed ${removable.length} filler entries to restore ${cat.name} = 100 books.`);
    }
  }

  // Final Strict Verification
  console.log('\n=== Post-Upgrade Verification ===');
  const totalBooks = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const distinctTitles = db.prepare('SELECT COUNT(DISTINCT normalized_title) AS c FROM books').get().c;
  const pdCount = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
  const famousCount = db.prepare('SELECT COUNT(*) AS c FROM books WHERE is_featured = 2').get().c;
  const missingCovers = db.prepare("SELECT COUNT(*) AS c FROM books WHERE cover_url IS NULL OR TRIM(cover_url) = ''").get().c;

  const perCat = db
    .prepare(`
      SELECT c.name, COUNT(b.id) AS total,
             SUM(CASE WHEN b.is_featured = 2 THEN 1 ELSE 0 END) AS famous,
             SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS pd
      FROM categories c
      LEFT JOIN books b ON b.category_id = c.id
      GROUP BY c.id
      ORDER BY c.display_order
    `)
    .all();

  for (const row of perCat) {
    console.log(`  [${row.total === 100 ? 'OK' : 'FAIL'}] ${row.name.padEnd(20)} ${row.total} books (${row.famous} famous bestsellers, ${row.pd} PD full-text)`);
  }

  console.log(`\n  Added: ${totalAdded} | Upgraded: ${totalUpgraded} | Missed: ${totalMissed}`);
  console.log(`  Total Books: ${totalBooks} | Distinct Titles: ${distinctTitles} | Famous Tier: ${famousCount} | PD Full-Text: ${pdCount} | Missing Covers: ${missingCovers}`);

  if (totalBooks !== 1000 || distinctTitles !== 1000 || missingCovers !== 0 || !perCat.every((r) => r.total === 100)) {
    console.error('\n[FAIL] Assertions failed after upgrade!');
    process.exit(1);
  }
  console.log('\n[PASS] BookVerse upgraded cleanly with famous & popular bestsellers across all 10 categories!');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
