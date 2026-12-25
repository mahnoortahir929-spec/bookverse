import bcrypt from 'bcryptjs';
import { db, initSchema } from '../db/database.js';
import { normalizeTitle, countWords } from '../db/utils.js';
import { CATEGORIES, GUTENBERG_ANCHORS, CATEGORY_QUERIES } from './catalogConfig.js';

const USER_AGENT = 'BookVerse-Digital-Library/1.0 (https://github.com/bookverse-library)';
const TARGET_PER_CATEGORY = 100;

const BLOCKED_TITLE_PATTERNS = [
  /\bstudy guide\b/i,
  /\bsummary\b/i,
  /\bsparknotes\b/i,
  /\bcliffnotes\b/i,
  /\bworkbook\b/i,
  /\bcompanion to\b/i,
  /\bannotated\b/i,
  /\bbox\s*set\b/i,
  /\bbundle\b/i,
  /\bomnibus\b/i,
  /\bcollection\s*\(\d/i,
  /\bcomplete works\b/i,
  /\bvol\.\s*\d/i,
  /\bvolume\s*\d/i,
  /\bpart\s*\d+\s*of\b/i,
  /\bbook\s+\d+\s*-\s*\d+/i,
  /\bbooks\s+\d+\s*-\s*\d+/i,
  /\bteacher'?s?\s+(guide|edition)\b/i,
  /\blesson plan\b/i,
  /\btrivia\b/i,
  /\bcoloring book\b/i,
  /\bjournal\s+notebook\b/i,
  /\bnotebook\b/i,
  /\bplanner\b/i,
  /\bcalendar\b/i,
  /\bdaily reader\b/i,
  /\b\[microform\]/i,
  /\b\[videorecording\]/i,
  /\baudio\s*cd\b/i,
  /\blarge print\b/i,
  /\bgraphic novel adaptation\b/i,
  /\bplay\s+script\b/i,
  /\breading group guide\b/i
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, { timeout = 14000, retries = 2, asJson = false } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(timeout)
      });
      if (!res.ok) {
        if (res.status >= 500 || res.status === 429) {
          await sleep(1200 * (attempt + 1));
          lastErr = new Error(`HTTP ${res.status} for ${url}`);
          continue;
        }
        return null;
      }
      return asJson ? await res.json() : await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(1000 * (attempt + 1));
    }
  }
  console.warn(`  [warn] failed fetch (${lastErr?.message}): ${url}`);
  return null;
}

function stripGutenbergBoilerplate(raw) {
  let text = String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const startMatch = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (startMatch) {
    text = text.slice(startMatch.index + startMatch[0].length);
  }
  const endMatch = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (endMatch) {
    text = text.slice(0, endMatch.index);
  }
  // Remove leading translator / producer lines if short
  text = text.replace(/^\s*(?:Produced by[^\n]*\n+|Transcribed by[^\n]*\n+|E-text prepared by[^\n]*\n+)+/i, '');
  return text.trim();
}

function splitIntoChapters(cleanedText) {
  const lines = cleanedText.split('\n');
  const headingRegex = /^(?:CHAPTER|BOOK|PART|ACT|LETTER|CANTO|SECTION|VOLUME|STAVE|PROLOGUE|EPILOGUE|MEDITATION)\s+(?:[IVXLCDM]+|\d+|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE)\b[^\n]{0,80}$/i;
  const chapters = [];
  let currentTitle = 'Opening';
  let currentLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const prevBlank = i === 0 || lines[i - 1].trim() === '';
    const isShortHeading =
      prevBlank &&
      line.length >= 3 &&
      line.length <= 72 &&
      headingRegex.test(line);

    if (isShortHeading) {
      const body = currentLines.join('\n').trim();
      if (countWords(body) >= 40) {
        chapters.push({ title: currentTitle, content: body });
      }
      currentTitle = line.replace(/\s+/g, ' ').replace(/\.$/, '');
      currentLines = [];
    } else {
      currentLines.push(lines[i]);
    }
  }

  const tail = currentLines.join('\n').trim();
  if (countWords(tail) >= 30) {
    chapters.push({ title: currentTitle, content: tail });
  }

  // If no chapter headings matched (or huge single section), chunk into readable parts
  if (chapters.length <= 1 || chapters.some((c) => countWords(c.content) > 18000)) {
    const allParas = cleanedText
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
      .filter((p) => p.length > 0);

    const rebuilt = [];
    let partIdx = 1;
    let buf = [];
    let wc = 0;
    for (const para of allParas) {
      const pw = countWords(para);
      if (wc > 0 && wc + pw > 2400) {
        rebuilt.push({ title: `Part ${partIdx++}`, content: buf.join('\n\n') });
        buf = [para];
        wc = pw;
      } else {
        buf.push(para);
        wc += pw;
      }
    }
    if (buf.length > 0) {
      rebuilt.push({ title: `Part ${partIdx}`, content: buf.join('\n\n') });
    }
    return rebuilt.slice(0, 120);
  }

  // Avoid duplicate/TOC stub chapters (e.g. a chapter heading followed by only 1-2 lines)
  const filtered = chapters.filter((c) => countWords(c.content) >= 60);
  return filtered.length > 0 ? filtered.slice(0, 120) : chapters.slice(0, 120);
}

function cleanAuthor(authorRaw) {
  if (!authorRaw) return '';
  let a = String(authorRaw).trim().replace(/\s+/g, ' ');
  if (a.includes(',') && a.split(',').length === 2) {
    const [last, first] = a.split(',').map((s) => s.trim());
    if (first && last && first.length < 30 && last.length < 30 && !/\d/.test(first)) {
      a = `${first} ${last}`;
    }
  }
  return a;
}

function cleanTitle(titleRaw) {
  return String(titleRaw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*[:;]\s*$/, '');
}

function isCleanBookCandidate(doc, usedNormTitles, usedKeys) {
  if (!doc || !doc.key || !doc.title || !Array.isArray(doc.author_name) || doc.author_name.length === 0) {
    return false;
  }
  const coverId = Number(doc.cover_i);
  if (!Number.isInteger(coverId) || coverId <= 0) {
    return false;
  }
  const title = cleanTitle(doc.title);
  if (title.length < 3 || title.length > 90) return false;
  if (BLOCKED_TITLE_PATTERNS.some((re) => re.test(title))) return false;
  if (/^[^a-zA-Z]*$/.test(title)) return false;

  const author = cleanAuthor(doc.author_name[0]);
  if (!author || author.length < 2 || author.length > 70 || /\bunknown\b/i.test(author)) return false;

  const norm = normalizeTitle(title);
  if (!norm || norm.length < 2 || usedNormTitles.has(norm)) return false;
  if (usedKeys.has(doc.key)) return false;

  // Avoid overly obscure foreign-only entries when English is available
  if (Array.isArray(doc.language) && doc.language.length > 0 && !doc.language.includes('eng')) {
    return false;
  }

  return true;
}

function buildDescriptionFromDoc(doc, title, author, categoryName, genre, year) {
  const firstSentence =
    typeof doc.first_sentence === 'string'
      ? doc.first_sentence
      : Array.isArray(doc.first_sentence) && typeof doc.first_sentence[0] === 'string'
        ? doc.first_sentence[0]
        : null;

  const yearPart = year && year > 0 ? ` published in ${year}` : '';
  const subjects = Array.isArray(doc.subject)
    ? doc.subject
        .filter((s) => typeof s === 'string' && s.length > 3 && s.length < 34 && !/[:()\[\],]|nyt:|reading level|grade/i.test(s))
        .slice(0, 4)
    : [];

  let desc = `${title} is a ${genre.toLowerCase()} work by ${author}${yearPart}, cataloged in BookVerse's ${categoryName} collection.`;
  if (subjects.length > 0) {
    desc += ` Key themes include ${subjects.join(', ')}.`;
  }
  if (firstSentence && firstSentence.length > 15 && firstSentence.length < 260) {
    desc += ` Opening line: “${firstSentence.replace(/\s+/g, ' ').trim()}”`;
  }
  return desc;
}

function buildPreviewChapters(doc, title, author, categoryName, genre, year, availability) {
  const firstSentence =
    typeof doc.first_sentence === 'string'
      ? doc.first_sentence
      : Array.isArray(doc.first_sentence) && typeof doc.first_sentence[0] === 'string'
        ? doc.first_sentence[0]
        : null;

  const subjects = Array.isArray(doc.subject)
    ? doc.subject
        .filter((s) => typeof s === 'string' && s.length > 3 && s.length < 40 && !/[:()\[\]]|nyt:|grade|large type/i.test(s))
        .slice(0, 8)
    : [];

  const availabilityNote =
    availability === 'open_library_lending'
      ? 'This edition is listed with digital lending or public access through Open Library. Use the official Open Library link below to borrow or view the full authorized scan.'
      : 'This title is protected under copyright. BookVerse displays bibliographic details and any authorized excerpt metadata only, without reproducing protected chapters.';

  const overviewLines = [
    `${title} — written by ${author}${year ? ` (${year})` : ''}.`,
    `Collection: ${categoryName}  •  Genre: ${genre}${doc.number_of_pages_median ? `  •  Approx. ${doc.number_of_pages_median} pages` : ''}.`,
    availabilityNote
  ];
  if (subjects.length > 0) {
    overviewLines.push(`Catalog Subjects: ${subjects.join(' · ')}.`);
  }

  const chapters = [
    {
      title: 'Authorized Preview & Edition Notes',
      content: overviewLines.join('\n\n')
    }
  ];

  if (firstSentence && firstSentence.trim().length > 12) {
    chapters.push({
      title: 'Authorized Opening Excerpt',
      content: `“${firstSentence.replace(/\s+/g, ' ').trim()}”\n\nOpening line sourced from the Open Library bibliographic catalog. Continue reading the complete authorized edition through the official library link.`
    });
  }

  const externalUrl = `https://openlibrary.org${doc.key}`;
  chapters.push({
    title: 'Where to Read the Complete Edition',
    content: `You can explore editions, library borrowing options, and verified metadata for ${title} directly at Open Library:\n\n${externalUrl}\n\nBookVerse honors author and publisher rights by providing full in-app text for public-domain works and verified previews for copyrighted titles.`
  });

  return chapters;
}

function mapLanguage(langArr) {
  if (!Array.isArray(langArr) || langArr.length === 0) return 'English';
  if (langArr.includes('eng')) return 'English';
  const map = { fre: 'French', spa: 'Spanish', ger: 'German', ita: 'Italian', por: 'Portuguese', rus: 'Russian' };
  return map[langArr[0]] || 'English';
}

async function seed() {
  console.log('=== BookVerse 1,000-Book Seeder ===');
  initSchema();

  // 1. Upsert all 10 categories
  const upsertCategory = db.prepare(`
    INSERT INTO categories (slug, name, description, accent_color, display_order)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      accent_color = excluded.accent_color,
      display_order = excluded.display_order
  `);
  for (const cat of CATEGORIES) {
    upsertCategory.run(cat.slug, cat.name, cat.description, cat.accent_color, cat.display_order);
  }
  const catRows = db.prepare('SELECT id, slug, name FROM categories ORDER BY display_order').all();
  const catBySlug = Object.fromEntries(catRows.map((c) => [c.slug, c]));

  // Track already-inserted normalized titles and Open Library keys for idempotency
  const existingBooks = db.prepare('SELECT id, normalized_title, open_library_key, gutenberg_id, category_id FROM books').all();
  const usedNormTitles = new Set(existingBooks.map((b) => b.normalized_title));
  const usedKeys = new Set(existingBooks.map((b) => b.open_library_key).filter(Boolean));
  const existingGutenberg = new Set(existingBooks.map((b) => b.gutenberg_id).filter(Boolean));

  const countByCatId = {};
  for (const c of catRows) countByCatId[c.id] = 0;
  for (const b of existingBooks) {
    countByCatId[b.category_id] = (countByCatId[b.category_id] || 0) + 1;
  }

  const insertBook = db.prepare(`
    INSERT INTO books (
      book_uid, open_library_key, gutenberg_id, title, normalized_title, author,
      category_id, genre, cover_url, description, publication_year, language,
      page_count, rating, reading_availability, preview_text, external_read_url, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertContent = db.prepare(`
    INSERT OR REPLACE INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
    VALUES (?, ?, ?, ?, ?)
  `);

  // 2. Fetch & insert real public-domain Project Gutenberg anchor books (59 curated works)
  const pendingAnchors = GUTENBERG_ANCHORS.filter((a) => !existingGutenberg.has(a.gutenbergId) && !usedNormTitles.has(normalizeTitle(a.title)));
  console.log(`\n[1/3] Seeding ${pendingAnchors.length} new public-domain anchor books (${GUTENBERG_ANCHORS.length} total curated)...`);

  let anchorInserted = 0;
  const BATCH_SIZE = 4;
  for (let i = 0; i < pendingAnchors.length; i += BATCH_SIZE) {
    const batch = pendingAnchors.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (anchor) => {
        const cat = catBySlug[anchor.category];
        if (!cat) return;

        // Fetch full text from Project Gutenberg + Open Library cover/rating in parallel
        const gutUrl = `https://www.gutenberg.org/cache/epub/${anchor.gutenbergId}/pg${anchor.gutenbergId}.txt`;
        const olSearchUrl = `https://openlibrary.org/search.json?title=${encodeURIComponent(anchor.title)}&author=${encodeURIComponent(anchor.author.split(' ').slice(-1)[0])}&limit=5&fields=key,cover_i,ratings_average,first_publish_year,number_of_pages_median`;

        const [rawText, olData] = await Promise.all([
          fetchWithRetry(gutUrl, { timeout: 22000, retries: 2, asJson: false }),
          fetchWithRetry(olSearchUrl, { timeout: 12000, retries: 2, asJson: true })
        ]);

        if (!rawText || rawText.length < 2000) {
          console.warn(`  [skip] Gutenberg ${anchor.gutenbergId} (${anchor.title}) text unavailable`);
          return;
        }

        const cleaned = stripGutenbergBoilerplate(rawText);
        const chapters = splitIntoChapters(cleaned);
        const totalWords = chapters.reduce((sum, ch) => sum + countWords(ch.content), 0);
        if (totalWords < 1000) {
          console.warn(`  [skip] Gutenberg ${anchor.gutenbergId} (${anchor.title}) too short (${totalWords} words)`);
          return;
        }

        const docs = Array.isArray(olData?.docs) ? olData.docs : [];
        const bestDoc = docs.find((d) => Number.isInteger(Number(d.cover_i)) && Number(d.cover_i) > 0) || docs[0] || {};
        const coverId = Number(bestDoc.cover_i);
        // Official Open Library cover or official Project Gutenberg cover image
        const coverUrl =
          Number.isInteger(coverId) && coverId > 0
            ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
            : `https://www.gutenberg.org/cache/epub/${anchor.gutenbergId}/pg${anchor.gutenbergId}.cover.medium.jpg`;

        const norm = normalizeTitle(anchor.title);
        if (usedNormTitles.has(norm)) return;

        const rating =
          typeof bestDoc.ratings_average === 'number' && bestDoc.ratings_average > 0
            ? Math.round(bestDoc.ratings_average * 100) / 100
            : null;
        const pageCount = Math.max(40, Math.round(totalWords / 275));
        const previewSnippet = chapters[0].content.slice(0, 420).replace(/\s+/g, ' ').trim();
        const bookUid = `BV-PD-${anchor.gutenbergId}`;
        const externalUrl = `https://www.gutenberg.org/ebooks/${anchor.gutenbergId}`;

        try {
          const info = insertBook.run(
            bookUid,
            bestDoc.key || null,
            anchor.gutenbergId,
            anchor.title,
            norm,
            anchor.author,
            cat.id,
            anchor.genre,
            coverUrl,
            anchor.description,
            anchor.year,
            'English',
            pageCount,
            rating,
            'full_public_domain',
            previewSnippet,
            externalUrl,
            1
          );
          insertContent.run(
            Number(info.lastInsertRowid),
            'full_public_domain',
            `Project Gutenberg Public Domain Edition (#${anchor.gutenbergId})`,
            JSON.stringify(chapters),
            totalWords
          );
          usedNormTitles.add(norm);
          if (bestDoc.key) usedKeys.add(bestDoc.key);
          countByCatId[cat.id] = (countByCatId[cat.id] || 0) + 1;
          anchorInserted++;
          console.log(`  [+] PD #${anchor.gutenbergId} "${anchor.title}" -> ${cat.name} (${totalWords.toLocaleString()} words, ${chapters.length} ch)`);
        } catch (err) {
          console.warn(`  [skip] DB insert failed for ${anchor.title}: ${err.message}`);
        }
      })
    );
    await sleep(300);
  }
  console.log(`  Inserted ${anchorInserted} public-domain anchor books.`);

  // 3. Fill each category to EXACTLY 100 unique books via Open Library Search API
  console.log('\n[2/3] Filling each category to EXACTLY 100 unique books via Open Library...');
  const FIELDS = 'key,title,author_name,cover_i,first_publish_year,number_of_pages_median,ratings_average,subject,language,first_sentence,ebook_access,public_scan_b,ia';

  for (const cat of catRows) {
    let needed = TARGET_PER_CATEGORY - (countByCatId[cat.id] || 0);
    if (needed <= 0) {
      console.log(`  [ok] ${cat.name}: already at ${countByCatId[cat.id]}/${TARGET_PER_CATEGORY}`);
      continue;
    }
    console.log(`  [..] ${cat.name}: currently ${countByCatId[cat.id]}/${TARGET_PER_CATEGORY}, fetching ${needed} more...`);

    const queries = CATEGORY_QUERIES[cat.slug] || [{ q: `subject:"${cat.name}" language:eng`, genre: cat.name }];

    // Pass through subgenre queries, then paginate deeper if needed
    outer: for (let pass = 0; pass < 3; pass++) {
      for (const { q, genre } of queries) {
        if (countByCatId[cat.id] >= TARGET_PER_CATEGORY) break outer;
        const offset = pass * 100;
        const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=100&offset=${offset}&fields=${FIELDS}`;
        const data = await fetchWithRetry(url, { timeout: 15000, retries: 2, asJson: true });
        const docs = Array.isArray(data?.docs) ? data.docs : [];
        if (docs.length === 0) continue;

        for (const doc of docs) {
          if (countByCatId[cat.id] >= TARGET_PER_CATEGORY) break outer;
          if (!isCleanBookCandidate(doc, usedNormTitles, usedKeys)) continue;

          const title = cleanTitle(doc.title);
          const norm = normalizeTitle(title);
          const author = cleanAuthor(doc.author_name[0]);
          const coverUrl = `https://covers.openlibrary.org/b/id/${Number(doc.cover_i)}-L.jpg`;
          const year = Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null;
          const pageCount =
            Number.isInteger(doc.number_of_pages_median) && doc.number_of_pages_median >= 20 && doc.number_of_pages_median <= 2500
              ? doc.number_of_pages_median
              : 280;
          const rating =
            typeof doc.ratings_average === 'number' && doc.ratings_average > 0
              ? Math.round(doc.ratings_average * 100) / 100
              : null;
          const availability =
            doc.ebook_access === 'borrowable' || doc.ebook_access === 'public' || doc.public_scan_b === true
              ? 'open_library_lending'
              : 'authorized_preview';
          const description = buildDescriptionFromDoc(doc, title, author, cat.name, genre, year);
          const chapters = buildPreviewChapters(doc, title, author, cat.name, genre, year, availability);
          const totalWords = chapters.reduce((s, ch) => s + countWords(ch.content), 0);
          const previewText = chapters[0].content;
          const externalUrl = `https://openlibrary.org${doc.key}`;
          const olNumeric = String(doc.key).replace('/works/', '');
          const bookUid = `BV-${cat.slug.slice(0, 3).toUpperCase()}-${olNumeric}`;
          const isFeatured = countByCatId[cat.id] < 9 && rating !== null ? 1 : 0;

          try {
            const info = insertBook.run(
              bookUid,
              doc.key,
              null,
              title,
              norm,
              author,
              cat.id,
              genre,
              coverUrl,
              description,
              year,
              mapLanguage(doc.language),
              pageCount,
              rating,
              availability,
              previewText,
              externalUrl,
              isFeatured
            );
            insertContent.run(
              Number(info.lastInsertRowid),
              'authorized_preview',
              'Open Library Catalog & Authorized Preview',
              JSON.stringify(chapters),
              totalWords
            );
            usedNormTitles.add(norm);
            usedKeys.add(doc.key);
            countByCatId[cat.id] = (countByCatId[cat.id] || 0) + 1;
          } catch {
            // Skip rare UID / normalized title collisions
          }
        }
        await sleep(220);
      }
    }

    // Fallback broader search if still short of 100
    if (countByCatId[cat.id] < TARGET_PER_CATEGORY) {
      const fallbackUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(cat.name)}&limit=100&offset=0&fields=${FIELDS}`;
      const data = await fetchWithRetry(fallbackUrl, { timeout: 15000, retries: 2, asJson: true });
      for (const doc of Array.isArray(data?.docs) ? data.docs : []) {
        if (countByCatId[cat.id] >= TARGET_PER_CATEGORY) break;
        if (!isCleanBookCandidate(doc, usedNormTitles, usedKeys)) continue;
        const title = cleanTitle(doc.title);
        const norm = normalizeTitle(title);
        const author = cleanAuthor(doc.author_name[0]);
        const coverUrl = `https://covers.openlibrary.org/b/id/${Number(doc.cover_i)}-L.jpg`;
        const year = Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null;
        const pageCount =
          Number.isInteger(doc.number_of_pages_median) && doc.number_of_pages_median >= 20 && doc.number_of_pages_median <= 2500
            ? doc.number_of_pages_median
            : 280;
        const rating =
          typeof doc.ratings_average === 'number' && doc.ratings_average > 0
            ? Math.round(doc.ratings_average * 100) / 100
            : null;
        const availability =
          doc.ebook_access === 'borrowable' || doc.ebook_access === 'public' || doc.public_scan_b === true
            ? 'open_library_lending'
            : 'authorized_preview';
        const description = buildDescriptionFromDoc(doc, title, author, cat.name, cat.name, year);
        const chapters = buildPreviewChapters(doc, title, author, cat.name, cat.name, year, availability);
        const totalWords = chapters.reduce((s, ch) => s + countWords(ch.content), 0);
        const externalUrl = `https://openlibrary.org${doc.key}`;
        const bookUid = `BV-${cat.slug.slice(0, 3).toUpperCase()}-${String(doc.key).replace('/works/', '')}`;
        try {
          const info = insertBook.run(
            bookUid,
            doc.key,
            null,
            title,
            norm,
            author,
            cat.id,
            cat.name,
            coverUrl,
            description,
            year,
            mapLanguage(doc.language),
            pageCount,
            rating,
            availability,
            chapters[0].content,
            externalUrl,
            0
          );
          insertContent.run(
            Number(info.lastInsertRowid),
            'authorized_preview',
            'Open Library Catalog & Authorized Preview',
            JSON.stringify(chapters),
            totalWords
          );
          usedNormTitles.add(norm);
          usedKeys.add(doc.key);
          countByCatId[cat.id] = (countByCatId[cat.id] || 0) + 1;
        } catch {}
      }
    }

    console.log(`  [done] ${cat.name}: ${countByCatId[cat.id]}/${TARGET_PER_CATEGORY}`);
  }

  // 4. Seed Admin + Demo Reader accounts & initial library state
  console.log('\n[3/3] Seeding default users and demo reader library...');
  const adminHash = await bcrypt.hash('Admin123!', 10);
  const readerHash = await bcrypt.hash('Reader123!', 10);

  db.prepare(`
    INSERT INTO users (name, email, password_hash, role, preferences_json)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING
  `).run('BookVerse Curator', 'admin@bookverse.app', adminHash, 'admin', JSON.stringify({ fontSize: 18, theme: 'light', lineHeight: 1.85 }));

  db.prepare(`
    INSERT INTO users (name, email, password_hash, role, preferences_json)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING
  `).run('Clara Bennett', 'reader@bookverse.app', readerHash, 'user', JSON.stringify({ fontSize: 18, theme: 'light', lineHeight: 1.85 }));

  const reader = db.prepare('SELECT id FROM users WHERE email = ?').get('reader@bookverse.app');
  if (reader) {
    const samplePdBooks = db
      .prepare(`SELECT id, page_count FROM books WHERE reading_availability = 'full_public_domain' ORDER BY id ASC LIMIT 6`)
      .all();

    const addLib = db.prepare('INSERT OR IGNORE INTO user_library (user_id, book_id) VALUES (?, ?)');
    for (const b of samplePdBooks) {
      addLib.run(reader.id, b.id);
    }

    const addProgress = db.prepare(`
      INSERT OR IGNORE INTO reading_progress (user_id, book_id, current_page, total_pages, progress_percent)
      VALUES (?, ?, ?, ?, ?)
    `);
    const addBookmark = db.prepare(`
      INSERT OR IGNORE INTO bookmarks (user_id, book_id, page_number, note)
      VALUES (?, ?, ?, ?)
    `);

    if (samplePdBooks[0]) {
      const p = 14;
      const t = Math.max(40, samplePdBooks[0].page_count || 120);
      addProgress.run(reader.id, samplePdBooks[0].id, p, t, Math.round((p / t) * 1000) / 10);
      addBookmark.run(reader.id, samplePdBooks[0].id, 14, 'Wonderful opening scene and sharp dialogue.');
      addBookmark.run(reader.id, samplePdBooks[0].id, 3, 'Memorable introduction of the central family.');
    }
    if (samplePdBooks[1]) {
      const p = 22;
      const t = Math.max(40, samplePdBooks[1].page_count || 140);
      addProgress.run(reader.id, samplePdBooks[1].id, p, t, Math.round((p / t) * 1000) / 10);
      addBookmark.run(reader.id, samplePdBooks[1].id, 22, 'Key turning point in the narrative.');
    }
    if (samplePdBooks[2]) {
      const p = 7;
      const t = Math.max(40, samplePdBooks[2].page_count || 110);
      addProgress.run(reader.id, samplePdBooks[2].id, p, t, Math.round((p / t) * 1000) / 10);
      addBookmark.run(reader.id, samplePdBooks[2].id, 7, 'Atmospheric description worth revisiting.');
    }
  }

  // 5. Final Strict Assertions
  console.log('\n=== Verification Summary ===');
  const totalBooks = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const distinctTitles = db.prepare('SELECT COUNT(DISTINCT normalized_title) AS c FROM books').get().c;
  const pdCount = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
  const missingCovers = db.prepare("SELECT COUNT(*) AS c FROM books WHERE cover_url IS NULL OR TRIM(cover_url) = ''").get().c;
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

  for (const row of perCat) {
    const flag = row.total === TARGET_PER_CATEGORY ? 'OK' : 'FAIL';
    console.log(`  [${flag}] ${row.name.padEnd(20)} ${String(row.total).padStart(3)} books (${row.pd} public-domain full text)`);
  }

  console.log(`\n  Total Books:          ${totalBooks}`);
  console.log(`  Distinct Titles:      ${distinctTitles}`);
  console.log(`  Full Public-Domain:   ${pdCount}`);
  console.log(`  Missing Covers:       ${missingCovers}`);

  const allExact100 = perCat.length === 10 && perCat.every((r) => r.total === TARGET_PER_CATEGORY);
  if (!allExact100 || totalBooks !== 1000 || distinctTitles !== 1000 || missingCovers !== 0 || pdCount < 40) {
    console.error('\n[FAIL] Database assertions did not pass!');
    process.exit(1);
  }
  console.log('\n[PASS] BookVerse database verified: 10 categories × 100 unique books = 1,000 books.');
}

seed().catch((err) => {
  console.error('Fatal seed error:', err);
  process.exit(1);
});
