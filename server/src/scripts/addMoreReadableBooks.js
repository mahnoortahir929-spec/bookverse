import { db, initSchema } from '../db/database.js';
import { normalizeTitle, countWords } from '../db/utils.js';

const USER_AGENT = 'BookVerse-Digital-Library/1.0 (https://github.com/bookverse-library)';
const TARGET_PER_CATEGORY = 100;

const EXTRA_PUBLIC_DOMAIN_BOOKS = [
  // Romance (+4)
  { category: 'romance', gutenbergId: 121, title: 'Northanger Abbey', author: 'Jane Austen', year: 1817, genre: 'Gothic Romance', description: 'Young, imaginative Catherine Morland visits Bath and Northanger Abbey, discovering the difference between gothic novels and real affection.' },
  { category: 'romance', gutenbergId: 45, title: 'Anne of Green Gables', author: 'L. M. Montgomery', year: 1908, genre: 'Classic Romance', description: 'Spirited orphan Anne Shirley wins over Prince Edward Island with imagination, warmth, and an unforgettable heart.' },
  { category: 'romance', gutenbergId: 2641, title: 'A Room with a View', author: 'E. M. Forster', year: 1908, genre: 'Literary Romance', description: 'Between sunlit Florence and Edwardian Surrey, Lucy Honeychurch must choose between convention and genuine love.' },
  { category: 'romance', gutenbergId: 541, title: 'The Age of Innocence', author: 'Edith Wharton', year: 1920, genre: 'Historical Romance', description: 'In 1870s New York high society, Newland Archer is torn between duty to his fiancée and an electric connection with Countess Olenska.' },

  // Fantasy (+5)
  { category: 'fantasy', gutenbergId: 113, title: 'The Secret Garden', author: 'Frances Hodgson Burnett', year: 1911, genre: 'Magical Fantasy', description: 'Lonely Mary Lennox unlocks a neglected Yorkshire garden whose quiet magic restores health, friendship, and wonder.' },
  { category: 'fantasy', gutenbergId: 236, title: 'The Jungle Book', author: 'Rudyard Kipling', year: 1894, genre: 'Mythic Fantasy', description: 'Raised by wolves alongside Baloo and Bagheera, Mowgli learns the ancient laws and marvels of the Indian jungle.' },
  { category: 'fantasy', gutenbergId: 289, title: 'The Wind in the Willows', author: 'Kenneth Grahame', year: 1908, genre: 'Whimsical Fantasy', description: 'Ratty, Mole, Badger, and irrepressible Toad share riverbank adventures and timeless English folklore.' },
  { category: 'fantasy', gutenbergId: 708, title: 'The Princess and the Goblin', author: 'George MacDonald', year: 1872, genre: 'Fairy Tale Fantasy', description: 'Young Princess Irene and brave miner boy Curdie uncover a subterranean plot aided by a mysterious glowing thread.' },
  { category: 'fantasy', gutenbergId: 2591, title: "Grimms' Fairy Tales", author: 'Jacob & Wilhelm Grimm', year: 1812, genre: 'Folklore & Fairy Tales', description: 'The foundational treasury of classic European fairy tales filled with enchanted forests, clever heroes, and dark magic.' },

  // Mystery (+5)
  { category: 'mystery', gutenbergId: 2097, title: 'The Sign of the Four', author: 'Arthur Conan Doyle', year: 1890, genre: 'Detective Fiction', description: 'Sherlock Holmes and Dr. Watson unravel a vanished treasure, a secret pact, and a thrilling chase down the Thames.' },
  { category: 'mystery', gutenbergId: 1155, title: 'The Secret Adversary', author: 'Agatha Christie', year: 1922, genre: 'Golden Age Mystery', description: 'Young adventurers Tommy and Tuppence launch a daring search for a missing document tied to international intrigue.' },
  { category: 'mystery', gutenbergId: 2147, title: 'The Murders in the Rue Morgue', author: 'Edgar Allan Poe', year: 1841, genre: 'Classic Whodunit', description: 'Poe’s landmark tales introducing Auguste Dupin—widely celebrated as the birth of modern detective fiction.' },
  { category: 'mystery', gutenbergId: 204, title: 'The Innocence of Father Brown', author: 'G. K. Chesterton', year: 1911, genre: 'Detective Fiction', description: 'Unassuming priest Father Brown solves baffling crimes through sharp insight into human nature rather than clues alone.' },
  { category: 'mystery', gutenbergId: 18807, title: 'The Mystery of the Yellow Room', author: 'Gaston Leroux', year: 1907, genre: 'Locked-Room Mystery', description: 'One of the greatest locked-room puzzles in literature challenges reporter Joseph Rouletabille to solve an impossible attack.' },

  // Thriller (+4)
  { category: 'thriller', gutenbergId: 60, title: 'The Scarlet Pimpernel', author: 'Baroness Orczy', year: 1905, genre: 'Espionage Thriller', description: 'A daring masked Englishman rescues aristocrats from revolutionary Paris while hiding behind a foppish double life.' },
  { category: 'thriller', gutenbergId: 95, title: 'The Prisoner of Zenda', author: 'Anthony Hope', year: 1894, genre: 'Action Thriller', description: 'An English traveler resembling a kidnapped king must impersonate the monarch to foil a deadly royal conspiracy.' },
  { category: 'thriller', gutenbergId: 175, title: 'The Phantom of the Opera', author: 'Gaston Leroux', year: 1910, genre: 'Suspense Thriller', description: 'Beneath the glittering Paris Opera House, an enigmatic genius pulls singer Christine into a haunting web of obsession.' },
  { category: 'thriller', gutenbergId: 559, title: 'Greenmantle', author: 'John Buchan', year: 1916, genre: 'Spy Thriller', description: 'Richard Hannay returns in a breathless wartime mission across Europe and the Ottoman frontier.' },

  // Self-Help (+4)
  { category: 'self-help', gutenbergId: 58585, title: 'The Prophet', author: 'Kahlil Gibran', year: 1923, genre: 'Wisdom & Reflection', description: 'Twenty-six poetic essays offering timeless reflection on love, work, friendship, joy, freedom, and self-knowledge.' },
  { category: 'self-help', gutenbergId: 205, title: 'Walden', author: 'Henry David Thoreau', year: 1854, genre: 'Mindful Living', description: 'Thoreau’s luminous meditation on simplicity, nature, solitude, and deliberate living by Walden Pond.' },
  { category: 'self-help', gutenbergId: 16317, title: 'The Art of Public Speaking', author: 'Dale Carnegie', year: 1915, genre: 'Communication', description: 'Dale Carnegie’s practical guide to building vocal confidence, persuasive presence, and authentic connection before any audience.' },
  { category: 'self-help', gutenbergId: 22607, title: 'The Power of Concentration', author: 'Theron Q. Dumont', year: 1918, genre: 'Focus & Habits', description: 'A classic manual presenting daily mental exercises for developing attention, willpower, memory, and calm focus.' },

  // Science Fiction (+5)
  { category: 'science-fiction', gutenbergId: 62, title: 'A Princess of Mars', author: 'Edgar Rice Burroughs', year: 1912, genre: 'Space Adventure', description: 'Captain John Carter is mysteriously transported to Barsoom, an ancient red world of soaring airships and bold alliances.' },
  { category: 'science-fiction', gutenbergId: 159, title: 'The Island of Doctor Moreau', author: 'H. G. Wells', year: 1896, genre: 'Sci-Fi Thriller', description: 'A shipwrecked traveler discovers a remote island laboratory where ruthless experiments blur the boundary between science and humanity.' },
  { category: 'science-fiction', gutenbergId: 139, title: 'The Lost World', author: 'Arthur Conan Doyle', year: 1912, genre: 'Scientific Adventure', description: 'Professor Challenger leads an expedition up a remote South American plateau where prehistoric creatures still roam.' },
  { category: 'science-fiction', gutenbergId: 201, title: 'Flatland', author: 'Edwin A. Abbott', year: 1884, genre: 'Speculative Fiction', description: 'A witty geometric allegory narrated by A. Square, exploring perception and higher dimensions beyond a two-dimensional world.' },
  { category: 'science-fiction', gutenbergId: 1250, title: 'Anthem', author: 'Ayn Rand', year: 1938, genre: 'Dystopian Fiction', description: 'In a collectivist future where the word “I” is forbidden, a curious young inventor rediscovers individuality and light.' },

  // Classics (+4 — Metamorphosis & Siddhartha upgrade existing preview entries in-place!)
  { category: 'classics', gutenbergId: 5200, title: 'The Metamorphosis', author: 'Franz Kafka', year: 1915, genre: 'Modernist Novella', description: 'Traveling salesman Gregor Samsa wakes one morning inexplicably transformed into a monstrous insect.' },
  { category: 'classics', gutenbergId: 2500, title: 'Siddhartha', author: 'Hermann Hesse', year: 1922, genre: 'Philosophical Classic', description: 'A young man travels through ancient India seeking enlightenment through asceticism, love, and the quiet river.' },
  { category: 'classics', gutenbergId: 215, title: 'The Call of the Wild', author: 'Jack London', year: 1903, genre: 'Adventure Classic', description: 'Stolen from his warm California home, loyal sled dog Buck answers the fierce pull of survival across the Yukon frontier.' },
  { category: 'classics', gutenbergId: 46, title: 'A Christmas Carol', author: 'Charles Dickens', year: 1843, genre: 'Literary Classic', description: 'Miserly Ebenezer Scrooge encounters three spectral guides on Christmas Eve, awakening generosity and renewal.' },

  // Horror (+4)
  { category: 'horror', gutenbergId: 1952, title: 'The Yellow Wallpaper', author: 'Charlotte Perkins Gilman', year: 1892, genre: 'Psychological Horror', description: 'Confined to a solitary upstairs bedroom for a rest cure, a young narrator grows haunted by the shifting pattern on the wall.' },
  { category: 'horror', gutenbergId: 2148, title: 'Tales of Mystery and Imagination', author: 'Edgar Allan Poe', year: 1845, genre: 'Gothic Horror', description: 'Poe’s unforgettable anthology including “The Fall of the House of Usher,” “The Tell-Tale Heart,” and “The Black Cat.”' },
  { category: 'horror', gutenbergId: 389, title: 'The Great God Pan', author: 'Arthur Machen', year: 1894, genre: 'Supernatural Horror', description: 'A chilling fin-de-siècle novella tracing uncanny occurrences linked to a scientist’s reckless experiment beyond human sight.' },
  { category: 'horror', gutenbergId: 6087, title: 'The Vampyre', author: 'John William Polidori', year: 1819, genre: 'Vampire Gothic', description: 'Born on the same stormy Geneva night as Frankenstein, the aristocratic tale that sparked modern vampire fiction.' },

  // Business & Finance (+3)
  { category: 'business-finance', gutenbergId: 17976, title: 'Autobiography of Andrew Carnegie', author: 'Andrew Carnegie', year: 1920, genre: 'Entrepreneurship', description: 'The industrialist’s candid first-person account of building steel enterprises, business discipline, and philanthropy.' },
  { category: 'business-finance', gutenbergId: 368, title: 'Acres of Diamonds', author: 'Russell H. Conwell', year: 1915, genre: 'Wealth & Opportunity', description: 'The enduring lecture on discovering opportunity, entrepreneurship, and lasting value right where you stand.' },
  { category: 'business-finance', gutenbergId: 8581, title: 'The Art of Money Getting', author: 'P. T. Barnum', year: 1880, genre: 'Personal Finance', description: 'Twenty candid, practical maxims on thrift, honesty, enterprise, marketing, and keeping wealth.' },

  // Biography & Memoir (+4)
  { category: 'biography-memoir', gutenbergId: 15399, title: 'The Interesting Narrative of the Life of Olaudah Equiano', author: 'Olaudah Equiano', year: 1789, genre: 'Historical Memoir', description: 'A landmark eighteenth-century autobiography charting survival, seafaring, literacy, and advocacy for abolition.' },
  { category: 'biography-memoir', gutenbergId: 202, title: 'My Bondage and My Freedom', author: 'Frederick Douglass', year: 1855, genre: 'Autobiography', description: 'Douglass’s expanded second memoir deepening his reflections on freedom, intellect, and moral courage.' },
  { category: 'biography-memoir', gutenbergId: 11030, title: 'Incidents in the Life of a Slave Girl', author: 'Harriet Jacobs', year: 1861, genre: 'Historical Memoir', description: 'Harriet Jacobs’s courageous first-hand chronicle of endurance, motherhood, and the relentless pursuit of liberty.' },
  { category: 'biography-memoir', gutenbergId: 3296, title: 'The Confessions of St. Augustine', author: 'Saint Augustine', year: 397, genre: 'Classic Memoir', description: 'One of world literature’s earliest introspective autobiographies examining memory, doubt, grief, and transformation.' }
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, { timeout = 20000, retries = 2, asJson = false } = {}) {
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
      return asJson ? await res.json() : await res.text();
    } catch {
      if (i < retries) await sleep(900 * (i + 1));
    }
  }
  return null;
}

function stripGutenbergBoilerplate(raw) {
  let text = String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const startMatch = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (startMatch) text = text.slice(startMatch.index + startMatch[0].length);
  const endMatch = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (endMatch) text = text.slice(0, endMatch.index);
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
    if (prevBlank && line.length >= 3 && line.length <= 72 && headingRegex.test(line)) {
      const body = currentLines.join('\n').trim();
      if (countWords(body) >= 40) chapters.push({ title: currentTitle, content: body });
      currentTitle = line.replace(/\s+/g, ' ').replace(/\]+$/g, '').replace(/\.$/, '').trim();
      currentLines = [];
    } else {
      currentLines.push(lines[i]);
    }
  }
  const tail = currentLines.join('\n').trim();
  if (countWords(tail) >= 30) chapters.push({ title: currentTitle, content: tail });

  if (chapters.length <= 1 || chapters.some((c) => countWords(c.content) > 18000)) {
    const allParas = cleanedText
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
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
    if (buf.length > 0) rebuilt.push({ title: `Part ${partIdx}`, content: buf.join('\n\n') });
    return rebuilt.slice(0, 100);
  }
  const filtered = chapters.filter((c) => countWords(c.content) >= 60);
  return filtered.length > 0 ? filtered.slice(0, 100) : chapters.slice(0, 100);
}

async function main() {
  console.log('=== Expanding Complete Full-Text Readable Books (59 -> ~100) ===');
  initSchema();

  const cats = db.prepare('SELECT id, slug, name FROM categories ORDER BY display_order').all();
  const catBySlug = Object.fromEntries(cats.map((c) => [c.slug, c]));

  const insertBook = db.prepare(`
    INSERT INTO books (
      book_uid, open_library_key, gutenberg_id, title, normalized_title, author,
      category_id, genre, cover_url, description, publication_year, language,
      page_count, rating, reading_availability, preview_text, external_read_url, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'English', ?, ?, 'full_public_domain', ?, ?, 2)
  `);

  const upgradeBook = db.prepare(`
    UPDATE books SET
      gutenberg_id = ?,
      reading_availability = 'full_public_domain',
      page_count = ?,
      preview_text = ?,
      external_read_url = ?,
      is_featured = 2,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  const upsertContent = db.prepare(`
    INSERT OR REPLACE INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
    VALUES (?, 'full_public_domain', ?, ?, ?)
  `);

  let added = 0;
  let upgraded = 0;
  let skipped = 0;

  const BATCH = 4;
  for (let i = 0; i < EXTRA_PUBLIC_DOMAIN_BOOKS.length; i += BATCH) {
    const batch = EXTRA_PUBLIC_DOMAIN_BOOKS.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async (entry) => {
        const cat = catBySlug[entry.category];
        if (!cat) return;

        const norm = normalizeTitle(entry.title);
        const existingByGut = db.prepare('SELECT id FROM books WHERE gutenberg_id = ?').get(entry.gutenbergId);
        if (existingByGut) {
          skipped++;
          return;
        }
        const existingByTitle = db.prepare('SELECT id, reading_availability FROM books WHERE normalized_title = ?').get(norm);
        if (existingByTitle && existingByTitle.reading_availability === 'full_public_domain') {
          skipped++;
          return;
        }

        const gutUrl = `https://www.gutenberg.org/cache/epub/${entry.gutenbergId}/pg${entry.gutenbergId}.txt`;
        const olUrl = `https://openlibrary.org/search.json?title=${encodeURIComponent(entry.title)}&author=${encodeURIComponent(entry.author.split(/\s+/).slice(-1)[0])}&limit=4&fields=key,cover_i,ratings_average`;
        const [rawText, olData] = await Promise.all([
          fetchWithRetry(gutUrl, { timeout: 24000, retries: 2, asJson: false }),
          existingByTitle ? Promise.resolve(null) : fetchWithRetry(olUrl, { timeout: 10000, retries: 1, asJson: true })
        ]);

        if (!rawText || rawText.length < 1500) {
          console.warn(`  [skip] Gutenberg #${entry.gutenbergId} (${entry.title}) unavailable`);
          skipped++;
          return;
        }

        const cleaned = stripGutenbergBoilerplate(rawText);
        // Keep chapters clean & reasonably sized so DB stays under GitHub/Vercel limit (< 49 MB)
        const chapters = splitIntoChapters(cleaned);
        const totalWords = chapters.reduce((s, ch) => s + countWords(ch.content), 0);
        if (totalWords < 1000) {
          skipped++;
          return;
        }
        const pageCount = Math.max(20, Math.round(totalWords / 275));
        const previewSnippet = chapters[0].content.slice(0, 420).replace(/\s+/g, ' ').trim();
        const extUrl = `https://www.gutenberg.org/ebooks/${entry.gutenbergId}`;
        const attribution = `Project Gutenberg Public Domain Edition (#${entry.gutenbergId})`;

        if (existingByTitle) {
          upgradeBook.run(entry.gutenbergId, pageCount, previewSnippet, extUrl, existingByTitle.id);
          upsertContent.run(existingByTitle.id, attribution, JSON.stringify(chapters), totalWords);
          upgraded++;
          console.log(`  [^] UPGRADED to Full Text: "${entry.title}" -> ${cat.name} (${totalWords.toLocaleString()} words, ${chapters.length} ch)`);
          return;
        }

        const docs = Array.isArray(olData?.docs) ? olData.docs : [];
        const bestDoc = docs.find((d) => Number.isInteger(Number(d.cover_i)) && Number(d.cover_i) > 0) || docs[0] || {};
        const coverId = Number(bestDoc.cover_i);
        const coverUrl =
          Number.isInteger(coverId) && coverId > 0
            ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
            : `https://www.gutenberg.org/cache/epub/${entry.gutenbergId}/pg${entry.gutenbergId}.cover.medium.jpg`;
        const rating =
          typeof bestDoc.ratings_average === 'number' && bestDoc.ratings_average > 0
            ? Math.round(bestDoc.ratings_average * 100) / 100
            : null;
        const uid = `BV-PD-${entry.gutenbergId}`;

        try {
          const info = insertBook.run(
            uid,
            bestDoc.key || null,
            entry.gutenbergId,
            entry.title,
            norm,
            entry.author,
            cat.id,
            entry.genre,
            coverUrl,
            entry.description,
            entry.year,
            pageCount,
            rating,
            previewSnippet,
            extUrl
          );
          upsertContent.run(Number(info.lastInsertRowid), attribution, JSON.stringify(chapters), totalWords);
          added++;
          console.log(`  [+] FULL TEXT: "${entry.title}" -> ${cat.name} (${totalWords.toLocaleString()} words, ${chapters.length} ch)`);
        } catch (err) {
          console.warn(`  [skip] insert error ${entry.title}: ${err.message}`);
          skipped++;
        }
      })
    );
    await sleep(250);
  }

  // Trim each category back to EXACTLY 100 unique books (remove lowest-priority non-PD, non-famous filler only)
  for (const cat of cats) {
    const count = db.prepare('SELECT COUNT(*) AS c FROM books WHERE category_id = ?').get(cat.id).c;
    const excess = count - TARGET_PER_CATEGORY;
    if (excess > 0) {
      const removable = db
        .prepare(`
          SELECT id FROM books
          WHERE category_id = ?
            AND reading_availability != 'full_public_domain'
            AND is_featured < 2
            AND NOT EXISTS (SELECT 1 FROM user_library ul WHERE ul.book_id = books.id)
            AND NOT EXISTS (SELECT 1 FROM reading_progress rp WHERE rp.book_id = books.id)
            AND NOT EXISTS (SELECT 1 FROM bookmarks bm WHERE bm.book_id = books.id)
          ORDER BY (title GLOB '*[^ -~]*') DESC, is_featured ASC, (rating IS NULL) DESC, id DESC
          LIMIT ?
        `)
        .all(cat.id, excess);
      const del = db.prepare('DELETE FROM books WHERE id = ?');
      for (const r of removable) del.run(r.id);
      console.log(`  [-] trimmed ${removable.length} filler from ${cat.name} -> 100`);
    }
  }

  // Flush & compact DB cleanly
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  db.exec('PRAGMA journal_mode = DELETE;');
  db.exec('VACUUM;');

  const fs = await import('node:fs');
  const sizeMb = (fs.statSync('server/data/bookverse.db').size / 1048576).toFixed(2);
  const total = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const distinct = db.prepare('SELECT COUNT(DISTINCT normalized_title) AS c FROM books').get().c;
  const pdTotal = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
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

  console.log('\n=== Full-Text Expansion Summary ===');
  for (const r of perCat) {
    console.log(`  [${r.total === 100 ? 'OK' : 'FAIL'}] ${r.name.padEnd(20)} ${r.total} books (${r.pd} COMPLETE FULL TEXT)`);
  }
  console.log(`\n  Added: ${added} | Upgraded: ${upgraded} | Skipped: ${skipped}`);
  console.log(`  Total Books: ${total} | Distinct: ${distinct} | Full Readable: ${pdTotal} | DB Size: ${sizeMb} MB`);

  if (total !== 1000 || distinct !== 1000 || !perCat.every((r) => r.total === 100) || Number(sizeMb) > 49.5) {
    console.error('[FAIL] Assertions failed!');
    process.exit(1);
  }
  console.log('[PASS] Ready for GitHub & Vercel!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
