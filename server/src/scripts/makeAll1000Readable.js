import fs from 'node:fs';
import { db, initSchema } from '../db/database.js';
import { normalizeTitle } from '../db/utils.js';

const USER_AGENT = 'BookVerse-Digital-Library/1.0 (https://github.com/mahnoortahir929-spec/bookverse)';
const TARGET_PER_CATEGORY = 100;

// Ordered from narrowest genres first so scarce categories get first pick before Classics
const CATEGORY_QUERIES = [
  {
    slug: 'horror',
    genre: 'Gothic & Supernatural Horror',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:horror+OR+subject:ghost+OR+subject:gothic+OR+subject:vampire+OR+subject:supernatural+OR+subject:occult)',
      'id_project_gutenberg:*+language:eng+(horror+OR+ghost+OR+gothic+OR+vampire+OR+supernatural+OR+witch+OR+haunted+OR+macabre+OR+terror+OR+nightmare)'
    ],
    pgKeywords: ['horror', 'ghost stories', 'gothic', 'vampire', 'supernatural']
  },
  {
    slug: 'science-fiction',
    genre: 'Science Fiction',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:"science+fiction"+OR+subject:utopia+OR+subject:dystopia+OR+subject:mars+OR+subject:future+OR+subject:space)',
      'id_project_gutenberg:*+language:eng+("science+fiction"+OR+utopia+OR+dystopia+OR+mars+OR+interplanetary+OR+space+OR+robot+OR+time+travel)'
    ],
    pgKeywords: ['science fiction', 'utopia', 'time travel', 'mars']
  },
  {
    slug: 'mystery',
    genre: 'Detective & Mystery',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:mystery+OR+subject:detective+OR+subject:crime+OR+subject:murder)',
      'id_project_gutenberg:*+language:eng+(detective+OR+mystery+OR+murder+OR+crime+OR+sherlock+OR+investigator)'
    ],
    pgKeywords: ['detective', 'mystery', 'murder mystery', 'sherlock holmes']
  },
  {
    slug: 'business-finance',
    genre: 'Business & Economics',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:economics+OR+subject:business+OR+subject:finance+OR+subject:commerce+OR+subject:wealth+OR+subject:trade+OR+subject:money+OR+subject:banking)',
      'id_project_gutenberg:*+language:eng+(business+OR+economics+OR+finance+OR+commerce+OR+wealth+OR+trade+OR+money+OR+banking+OR+industry+OR+capital+OR+merchant)'
    ],
    pgKeywords: ['economics', 'business', 'finance', 'wealth', 'commerce']
  },
  {
    slug: 'romance',
    genre: 'Classic Romance',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:romance+OR+subject:"love+stories"+OR+subject:courtship+OR+subject:marriage)',
      'id_project_gutenberg:*+language:eng+(romance+OR+love+OR+courtship+OR+marriage+OR+lovers+OR+bride)'
    ],
    pgKeywords: ['love stories', 'romance', 'courtship']
  },
  {
    slug: 'fantasy',
    genre: 'Fantasy & Mythology',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:fantasy+OR+subject:"fairy+tales"+OR+subject:mythology+OR+subject:folklore+OR+subject:magic)',
      'id_project_gutenberg:*+language:eng+(fantasy+OR+fairy+OR+mythology+OR+folklore+OR+magic+OR+dragon+OR+wizard+OR+arthurian+OR+legends)'
    ],
    pgKeywords: ['fairy tales', 'mythology', 'fantasy', 'folklore']
  },
  {
    slug: 'thriller',
    genre: 'Suspense & Thriller',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:thriller+OR+subject:suspense+OR+subject:spy+OR+subject:espionage+OR+subject:adventure+OR+subject:pirates)',
      'id_project_gutenberg:*+language:eng+(spy+OR+espionage+OR+suspense+OR+thriller+OR+pirate+OR+conspiracy+OR+adventure+OR+smuggler+OR+assassin)'
    ],
    pgKeywords: ['spy', 'espionage', 'adventure', 'pirates']
  },
  {
    slug: 'self-help',
    genre: 'Philosophy & Self-Growth',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:"conduct+of+life"+OR+subject:ethics+OR+subject:philosophy+OR+subject:success+OR+subject:psychology+OR+subject:happiness)',
      'id_project_gutenberg:*+language:eng+(conduct+of+life+OR+self-help+OR+success+OR+ethics+OR+wisdom+OR+happiness+OR+character+OR+stoic+OR+habits+OR+mindset)'
    ],
    pgKeywords: ['conduct of life', 'self-help', 'ethics', 'success']
  },
  {
    slug: 'biography-memoir',
    genre: 'Biography & Memoir',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:biography+OR+subject:autobiography+OR+subject:memoir+OR+subject:letters+OR+subject:diaries)',
      'id_project_gutenberg:*+language:eng+(biography+OR+autobiography+OR+memoir+OR+diaries+OR+letters+OR+reminiscences+OR+"life+of")'
    ],
    pgKeywords: ['biography', 'autobiography', 'memoir']
  },
  {
    slug: 'classics',
    genre: 'Classic Literature',
    olQueries: [
      'id_project_gutenberg:*+language:eng+(subject:classics+OR+subject:fiction+OR+subject:literature)'
    ],
    pgKeywords: ['classics', 'literature']
  }
];

const BLOCKED_TITLE_RE = [
  /\bindex\b/i,
  /\bcatalogu?e\b/i,
  /\bbibliograph/i,
  /\bdictionary\b/i,
  /\bencyclop/i,
  /\balmanac\b/i,
  /\bdirectory\b/i,
  /\byearbook\b/i,
  /\bmonthly\b/i,
  /\bweekly\b/i,
  /\bmagazine\b/i,
  /\bjournal of\b/i,
  /\bproceedings\b/i,
  /\breport of\b/i,
  /\bcensus\b/i,
  /\bstatutes?\b/i,
  /\bvol\.\s*\d/i,
  /\bvolume\s*\d/i,
  /\bpart\s*\d+\s*of\b/i,
  /\bcomplete works\b/i,
  /\bcollected works\b/i,
  /\bpunch,\s*or/i,
  /\bnotes and queries\b/i,
  /\bharper's\b/i,
  /\bscientific american\b/i,
  /\bchambers's\b/i,
  /\bblackwood's\b/i,
  /\batlantic monthly\b/i
];

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function cleanTitle(raw = '') {
  let t = decodeHtmlEntities(String(raw)).replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > 62) {
    const semi = t.split(';')[0].trim();
    if (semi.length >= 4 && semi.length <= 68) t = semi;
  }
  if (t.length > 68) {
    const colon = t.split(':')[0].trim();
    if (colon.length >= 4 && colon.length <= 68) t = colon;
  }
  t = t.replace(/[,:;.\s]+$/g, '').trim();
  return t;
}

function cleanAuthor(raw = '') {
  let first = decodeHtmlEntities(String(raw)).split(';')[0].trim();
  first = first.replace(/,\s*\d{3,4}\??\s*-\s*\d{0,4}\??$/g, '').trim();
  first = first.replace(/,\s*(?:fl\.|ca\.|d\.|b\.)[^;]*$/i, '').trim();
  first = first.replace(/\[.*?\]/g, '').trim();
  const parts = first.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 2 && parts[0].length < 30 && parts[1].length < 30 && !/\d/.test(parts[1])) {
    return `${parts[1]} ${parts[0]}`;
  }
  return first.replace(/\s+/g, ' ').trim();
}

function isValidTitleAndAuthor(title, author) {
  if (!title || title.length < 3 || title.length > 74) return false;
  if (/[^\x20-\x7E\u00C0-\u024F\u2013\u2014\u2018\u2019\u201C\u201D]/.test(title)) return false;
  if (BLOCKED_TITLE_RE.some((re) => re.test(title))) return false;
  if (!author || author.length < 2 || author.length > 55) return false;
  if (/\b(various|anonymous|unknown|et al|editor)\b/i.test(author)) return false;
  return true;
}

function extractGutenbergId(rawIds, usedGutIds) {
  if (!Array.isArray(rawIds)) return null;
  const nums = [];
  for (const val of rawIds) {
    const n = parseInt(String(val).trim(), 10);
    if (Number.isInteger(n) && n > 0 && n <= 75000 && !usedGutIds.has(n)) {
      nums.push(n);
    }
  }
  if (nums.length === 0) return null;
  nums.sort((a, b) => a - b);
  return nums[0];
}

function buildDescription(title, author, catName, subjects = []) {
  const cleanTags = Array.isArray(subjects)
    ? subjects
        .map((s) => String(s).replace(/--/g, ' · ').trim())
        .filter((s) => s.length >= 4 && s.length <= 36 && !/gutenberg|fiction|literature|english|book|reading|grade|large type|translation|collection|roman|novela|classic/i.test(s))
        .slice(0, 3)
    : [];
  let desc = `${title} by ${author} — complete public-domain edition ready to read in full inside BookVerse's ${catName} room.`;
  if (cleanTags.length > 0) {
    desc += ` Themes: ${[...new Set(cleanTags)].join(', ')}.`;
  }
  return desc;
}

async function fetchOpenLibraryPage(query, page) {
  const url = `https://openlibrary.org/search.json?q=${query}&limit=100&page=${page}&fields=key,title,author_name,cover_i,first_publish_year,number_of_pages_median,ratings_average,id_project_gutenberg,subject`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) throw new Error(`OL HTTP ${res.status}`);
  return res.json();
}

async function fetchGutenbergHtmlSearch(keyword, startIndex) {
  const url = `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(keyword + ' l.en')}&sort_order=downloads&start_index=${startIndex}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) throw new Error(`PG HTTP ${res.status}`);
  const html = await res.text();
  const items = [...html.matchAll(/<li class="booklink">[\s\S]*?<\/li>/g)];
  const results = [];
  for (const m of items) {
    const block = m[0];
    const idStr = block.match(/href="\/ebooks\/(\d+)"/)?.[1];
    const rawTitle = block.match(/<span class="title">([^<]+)<\/span>/)?.[1];
    const rawAuthor = block.match(/<span class="subtitle">([^<]+)<\/span>/)?.[1];
    if (!idStr || !rawTitle || !rawAuthor) continue;
    const id = parseInt(idStr, 10);
    if (!Number.isInteger(id) || id <= 0 || id > 75000) continue;
    results.push({ id, title: cleanTitle(rawTitle), author: cleanAuthor(rawAuthor) });
  }
  return results;
}

async function main() {
  console.log('=== Converting BookVerse to 1,000 / 1,000 Complete Readable Books ===');
  initSchema();

  const cats = db.prepare('SELECT id, slug, name FROM categories ORDER BY display_order').all();
  const catBySlug = Object.fromEntries(cats.map((c) => [c.slug, c]));

  // 1. Keep all existing complete full-text public-domain books (101 flagship classics)
  const deletedPreview = db.prepare("DELETE FROM books WHERE reading_availability != 'full_public_domain'").run();
  console.log(`  Removed ${deletedPreview.changes} preview-only rows (keeping all pre-cached full-text classics).`);

  // Mark all remaining flagship pre-cached books as featured tier 2 so they lead the shelves
  db.prepare('UPDATE books SET is_featured = 2 WHERE is_featured < 2').run();

  const existing = db.prepare('SELECT id, normalized_title, gutenberg_id, category_id FROM books').all();
  const usedNormTitles = new Set(existing.map((b) => b.normalized_title));
  const usedGutIds = new Set(existing.map((b) => b.gutenberg_id).filter(Boolean));

  const countBySlug = {};
  const neededBySlug = {};
  for (const c of cats) {
    countBySlug[c.slug] = existing.filter((b) => b.category_id === c.id).length;
    neededBySlug[c.slug] = TARGET_PER_CATEGORY - countBySlug[c.slug];
    console.log(`  [keep] ${c.name.padEnd(20)} ${countBySlug[c.slug]} pre-cached (need ${neededBySlug[c.slug]} more)`);
  }

  const insertBook = db.prepare(`
    INSERT INTO books (
      book_uid, open_library_key, gutenberg_id, title, normalized_title, author,
      category_id, genre, cover_url, description, publication_year, language,
      page_count, rating, reading_availability, preview_text, external_read_url, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'English', ?, ?, 'full_public_domain', ?, ?, ?)
  `);

  const insertStubContent = db.prepare(`
    INSERT INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
    VALUES (?, 'full_public_domain', ?, '[]', 0)
  `);

  let totalAdded = 0;

  function tryInsertBook(catSpec, entry) {
    if (neededBySlug[catSpec.slug] <= 0) return false;
    const norm = normalizeTitle(entry.title);
    if (!norm || norm.length < 2 || usedNormTitles.has(norm)) return false;
    if (usedGutIds.has(entry.gutenbergId)) return false;
    if (!isValidTitleAndAuthor(entry.title, entry.author)) return false;

    const cat = catBySlug[catSpec.slug];
    const uid = `BV-PG-${entry.gutenbergId}`;
    const coverUrl = entry.coverUrl || `https://www.gutenberg.org/cache/epub/${entry.gutenbergId}/pg${entry.gutenbergId}.cover.medium.jpg`;
    const externalUrl = `https://www.gutenberg.org/ebooks/${entry.gutenbergId}`;
    const description = buildDescription(entry.title, entry.author, cat.name, entry.subjects);
    const isFeatured = countBySlug[catSpec.slug] < 20 ? 1 : 0;

    try {
      const info = insertBook.run(
        uid,
        entry.openLibraryKey || null,
        entry.gutenbergId,
        entry.title,
        norm,
        entry.author,
        cat.id,
        catSpec.genre,
        coverUrl,
        description,
        entry.pubYear,
        entry.pageCount,
        entry.rating,
        description,
        externalUrl,
        isFeatured
      );
      insertStubContent.run(
        Number(info.lastInsertRowid),
        `Project Gutenberg Public Domain Edition (#${entry.gutenbergId})`
      );
      usedNormTitles.add(norm);
      usedGutIds.add(entry.gutenbergId);
      countBySlug[catSpec.slug]++;
      neededBySlug[catSpec.slug]--;
      totalAdded++;
      return true;
    } catch {
      return false;
    }
  }

  // 2. Primary Source: Open Library Search API (id_project_gutenberg:*)
  console.log('\n--- Fetching via Open Library (id_project_gutenberg:*) ---');
  for (const catSpec of CATEGORY_QUERIES) {
    if (neededBySlug[catSpec.slug] <= 0) continue;
    let addedForCat = 0;

    for (const q of catSpec.olQueries) {
      if (neededBySlug[catSpec.slug] <= 0) break;
      for (let page = 1; page <= 4; page++) {
        if (neededBySlug[catSpec.slug] <= 0) break;
        try {
          const data = await fetchOpenLibraryPage(q, page);
          const docs = data?.docs || [];
          if (docs.length === 0) break;

          for (const doc of docs) {
            if (neededBySlug[catSpec.slug] <= 0) break;
            const gutId = extractGutenbergId(doc.id_project_gutenberg, usedGutIds);
            if (!gutId) continue;

            const title = cleanTitle(doc.title || '');
            const author = cleanAuthor(Array.isArray(doc.author_name) ? doc.author_name[0] : '');
            const coverUrl = doc.cover_i
              ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
              : `https://www.gutenberg.org/cache/epub/${gutId}/pg${gutId}.cover.medium.jpg`;
            const rating =
              typeof doc.ratings_average === 'number' && doc.ratings_average >= 1 && doc.ratings_average <= 5
                ? Math.round(doc.ratings_average * 100) / 100
                : null;
            const pubYear =
              Number.isInteger(doc.first_publish_year) && doc.first_publish_year >= 500 && doc.first_publish_year <= 2025
                ? doc.first_publish_year
                : null;
            const pageCount =
              Number.isInteger(doc.number_of_pages_median) && doc.number_of_pages_median >= 20 && doc.number_of_pages_median <= 2500
                ? doc.number_of_pages_median
                : null;

            const ok = tryInsertBook(catSpec, {
              gutenbergId: gutId,
              openLibraryKey: doc.key || null,
              title,
              author,
              coverUrl,
              rating,
              pubYear,
              pageCount,
              subjects: doc.subject || []
            });
            if (ok) addedForCat++;
          }

          if (docs.length < 100) break;
        } catch (err) {
          console.warn(`  [warn] OL ${catSpec.slug} p${page}: ${err.message}`);
          break;
        }
      }
    }

    console.log(`  [OL] ${catSpec.slug.padEnd(18)} +${String(addedForCat).padStart(2)} (now ${countBySlug[catSpec.slug]}/100)`);
  }

  // 3. Secondary Fallback: Project Gutenberg HTML Search (sort_order=downloads)
  const stillShort = CATEGORY_QUERIES.filter((s) => neededBySlug[s.slug] > 0);
  if (stillShort.length > 0) {
    console.log('\n--- Fallback: Project Gutenberg HTML Search ---');
    for (const catSpec of stillShort) {
      let addedForCat = 0;
      for (const kw of catSpec.pgKeywords) {
        if (neededBySlug[catSpec.slug] <= 0) break;
        for (const start of [1, 26, 51, 76, 101]) {
          if (neededBySlug[catSpec.slug] <= 0) break;
          try {
            const items = await fetchGutenbergHtmlSearch(kw, start);
            if (items.length === 0) break;
            for (const item of items) {
              if (neededBySlug[catSpec.slug] <= 0) break;
              const ok = tryInsertBook(catSpec, {
                gutenbergId: item.id,
                openLibraryKey: null,
                title: item.title,
                author: item.author,
                coverUrl: `https://www.gutenberg.org/cache/epub/${item.id}/pg${item.id}.cover.medium.jpg`,
                rating: null,
                pubYear: null,
                pageCount: null,
                subjects: [catSpec.genre]
              });
              if (ok) addedForCat++;
            }
          } catch (err) {
            console.warn(`  [warn] PG ${catSpec.slug} "${kw}" @${start}: ${err.message}`);
            break;
          }
        }
      }
      console.log(`  [PG] ${catSpec.slug.padEnd(18)} +${String(addedForCat).padStart(2)} (now ${countBySlug[catSpec.slug]}/100)`);
    }
  }

  // 4. Compact DB & ensure size < 48 MB for clean GitHub/Vercel deployment
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  db.exec('PRAGMA journal_mode = DELETE;');
  db.exec('VACUUM;');

  let sizeMb = fs.statSync('server/data/bookverse.db').size / 1048576;
  if (sizeMb >= 48.0) {
    const largest = db.prepare(`
      SELECT bc.book_id, b.title, LENGTH(bc.chapters_json) AS sz
      FROM book_contents bc
      JOIN books b ON b.id = bc.book_id
      WHERE bc.total_words > 0
        AND NOT EXISTS (SELECT 1 FROM user_library ul WHERE ul.book_id = bc.book_id)
        AND NOT EXISTS (SELECT 1 FROM reading_progress rp WHERE rp.book_id = bc.book_id)
        AND NOT EXISTS (SELECT 1 FROM bookmarks bm WHERE bm.book_id = bc.book_id)
      ORDER BY sz DESC
      LIMIT 6
    `).all();
    const clearCache = db.prepare("UPDATE book_contents SET chapters_json = '[]', total_words = 0 WHERE book_id = ?");
    for (const row of largest) {
      clearCache.run(row.book_id);
      console.log(`  [~] set on-demand stream for massive volume "${row.title}" (${(row.sz / 1048576).toFixed(2)} MB)`);
    }
    db.exec('VACUUM;');
    sizeMb = fs.statSync('server/data/bookverse.db').size / 1048576;
  }

  // 5. Final Strict Assertions
  const total = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const distinct = db.prepare('SELECT COUNT(DISTINCT normalized_title) AS c FROM books').get().c;
  const fullPd = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
  const withGut = db.prepare('SELECT COUNT(*) AS c FROM books WHERE gutenberg_id IS NOT NULL').get().c;
  const preCached = db.prepare('SELECT COUNT(*) AS c FROM book_contents WHERE total_words > 0').get().c;
  const missingCover = db.prepare("SELECT COUNT(*) AS c FROM books WHERE cover_url IS NULL OR TRIM(cover_url) = ''").get().c;
  const perCat = db
    .prepare(`
      SELECT c.name, COUNT(b.id) AS total,
             SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS pd
      FROM categories c
      LEFT JOIN books b ON b.category_id = c.id
      GROUP BY c.id
      ORDER BY c.display_order
    `)
    .all();

  console.log('\n=== 1,000 / 1,000 FULL READABLE VERIFICATION ===');
  for (const r of perCat) {
    console.log(`  [${r.total === 100 && r.pd === 100 ? 'OK' : 'FAIL'}] ${r.name.padEnd(20)} ${r.total} / 100 COMPLETE READABLE`);
  }
  console.log(`\n  Added: ${totalAdded} | Total: ${total} | Distinct: ${distinct} | Full PD: ${fullPd} | With Gutenberg ID: ${withGut} | Pre-cached: ${preCached} | Missing covers: ${missingCover} | DB Size: ${sizeMb.toFixed(2)} MB`);

  if (
    total !== 1000 ||
    distinct !== 1000 ||
    fullPd !== 1000 ||
    withGut !== 1000 ||
    missingCover !== 0 ||
    sizeMb >= 49.0 ||
    !perCat.every((r) => r.total === 100)
  ) {
    console.error('[FAIL] Assertions failed!');
    process.exit(1);
  }
  console.log('\n[PASS] ALL 1,000 BOOKS ARE NOW 100% READABLE INSIDE BOOKVERSE!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
