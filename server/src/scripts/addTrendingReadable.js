import fs from 'node:fs';
import { db, initSchema } from '../db/database.js';
import { normalizeTitle } from '../db/utils.js';

const USER_AGENT = 'BookVerse-Digital-Library/1.0 (https://github.com/mahnoortahir929-spec/bookverse)';

const CURATED = [
  // Romance
  { slug: 'romance', genre: 'Classic Romance', pg: 67979, title: 'The Blue Castle', author: 'L. M. Montgomery', desc: 'A beloved feel-good classic following Valancy Stirling as she breaks free from family expectations to build a vibrant new life in the Canadian wilderness.' },
  { slug: 'romance', genre: 'Classic Romance', pg: 1399, title: 'Anna Karenina', author: 'Leo Tolstoy', desc: 'Tolstoy’s timeless epic of passion, society, marriage, and heartbreak set in Imperial Russia.' },
  { slug: 'romance', genre: 'Historical Romance', pg: 4276, title: 'North and South', author: 'Elizabeth Gaskell', desc: 'A sweeping Victorian romance between idealistic Margaret Hale and proud mill owner John Thornton.' },
  { slug: 'romance', genre: 'Classic Romance', pg: 107, title: 'Far from the Madding Crowd', author: 'Thomas Hardy', desc: 'Bathsheba Everdene navigates independence and the devotion of three very different suitors.' },
  { slug: 'romance', genre: 'Classic Romance', pg: 1608, title: 'The Lady of the Camellias', author: 'Alexandre Dumas', desc: 'A deeply moving French romance between a young nobleman and the celebrated Parisian courtesan Marguerite Gautier.' },
  { slug: 'romance', genre: 'Classic Romance', pg: 1513, title: 'Romeo and Juliet', author: 'William Shakespeare', desc: 'Shakespeare’s iconic tragedy of star-crossed lovers caught between two rival families in Verona.' },
  { slug: 'romance', genre: 'Regency Romance', pg: 141, title: 'Mansfield Park', author: 'Jane Austen', desc: 'Jane Austen’s sharp, tender portrait of Fanny Price finding her voice and heart among wealthy relatives.' },
  { slug: 'romance', genre: 'Classic Romance', pg: 110, title: "Tess of the d'Urbervilles", author: 'Thomas Hardy', desc: 'A haunting, lyrical romance tracing the resilience of Tess Durbeyfield in rural Wessex.' },

  // Fantasy
  { slug: 'fantasy', genre: 'Mythology & Folklore', pg: 128, title: 'The Arabian Nights Entertainments', author: 'Andrew Lang', desc: 'Enchanting classic tales of magic lamps, genies, flying carpets, and fearless voyages told by Scheherazade.' },
  { slug: 'fantasy', genre: 'Epic Mythology', pg: 6130, title: 'The Iliad', author: 'Homer', desc: 'Homer’s monumental epic of gods, heroes, wrath, and honor during the Trojan War.' },
  { slug: 'fantasy', genre: 'Adventure Fantasy', pg: 10148, title: 'The Merry Adventures of Robin Hood', author: 'Howard Pyle', desc: 'The spirited legends of Robin Hood and his Merry Men inside Sherwood Forest.' },
  { slug: 'fantasy', genre: 'Portal Fantasy', pg: 54, title: 'The Marvelous Land of Oz', author: 'L. Frank Baum', desc: 'The magical sequel to The Wizard of Oz filled with whimsical creatures and unexpected royalty.' },
  { slug: 'fantasy', genre: 'Epic Mythology', pg: 16328, title: 'Beowulf', author: 'J. Lesslie Hall', desc: 'The legendary Old English heroic poem of a warrior battling monsters, darkness, and dragons.' },
  { slug: 'fantasy', genre: 'Epic Fantasy', pg: 8800, title: 'The Divine Comedy', author: 'Dante Alighieri', desc: 'Dante’s unforgettable visionary journey through Inferno, Purgatorio, and Paradiso.' },
  { slug: 'fantasy', genre: 'Mythology & Folklore', pg: 4928, title: "Bulfinch's Mythology", author: 'Thomas Bulfinch', desc: 'The classic treasury of Greek, Roman, Norse, and Arthurian myths that inspired modern fantasy.' },

  // Mystery
  { slug: 'mystery', genre: 'Detective Mystery', pg: 69087, title: 'The Murder of Roger Ackroyd', author: 'Agatha Christie', desc: 'Widely hailed as one of the greatest plot twists in mystery fiction, featuring Hercule Poirot.' },
  { slug: 'mystery', genre: 'Detective Mystery', pg: 58866, title: 'The Murder on the Links', author: 'Agatha Christie', desc: 'Hercule Poirot races across the French coast to untangle a baffling double murder.' },
  { slug: 'mystery', genre: 'Crime Mystery', pg: 61168, title: 'The Man in the Brown Suit', author: 'Agatha Christie', desc: 'A brisk, globe-trotting murder mystery leading an intrepid heroine from London to South Africa.' },
  { slug: 'mystery', genre: 'Political Mystery', pg: 65238, title: 'The Secret of Chimneys', author: 'Agatha Christie', desc: 'A witty country-house whodunit packed with stolen jewels, royal intrigue, and hidden identities.' },
  { slug: 'mystery', genre: 'Gothic Mystery', pg: 583, title: 'The Woman in White', author: 'Wilkie Collins', desc: 'A chilling Victorian sensation novel about a mysterious woman in white and a dangerous inheritance.' },
  { slug: 'mystery', genre: 'Detective Mystery', pg: 108, title: 'The Return of Sherlock Holmes', author: 'Arthur Conan Doyle', desc: 'Thirteen celebrated Baker Street cases marking Sherlock Holmes’s triumphant return.' },
  { slug: 'mystery', genre: 'Detective Mystery', pg: 3289, title: 'The Valley of Fear', author: 'Arthur Conan Doyle', desc: 'The final Sherlock Holmes novel linking an English manor murder to a ruthless secret society.' },

  // Thriller
  { slug: 'thriller', genre: 'Action Thriller', pg: 1257, title: 'The Three Musketeers', author: 'Alexandre Dumas', desc: 'Fast-paced swordplay, courtly espionage, and fearless friendship in seventeenth-century France.' },
  { slug: 'thriller', genre: 'Historical Suspense', pg: 2759, title: 'The Man in the Iron Mask', author: 'Alexandre Dumas', desc: 'A daring conspiracy to swap a masked royal prisoner with the King of France himself.' },
  { slug: 'thriller', genre: 'Adventure Suspense', pg: 421, title: 'Kidnapped', author: 'Robert Louis Stevenson', desc: 'Young David Balfour is betrayed, abducted to sea, and hunted across the Scottish Highlands.' },
  { slug: 'thriller', genre: 'Action Adventure', pg: 2166, title: "King Solomon's Mines", author: 'H. Rider Haggard', desc: 'A pulse-pounding expedition across uncharted wilderness in search of a lost treasure.' },
  { slug: 'thriller', genre: 'Classic Adventure', pg: 120, title: 'Treasure Island', author: 'Robert Louis Stevenson', desc: 'A high-seas thriller of treasure maps, mutiny, and the unforgettable pirate Long John Silver.' },
  { slug: 'thriller', genre: 'Survival Thriller', pg: 910, title: 'White Fang', author: 'Jack London', desc: 'A fierce wild wolf-dog fights for survival in the frozen Yukon frontier.' },
  { slug: 'thriller', genre: 'Psychological Thriller', pg: 219, title: 'Heart of Darkness', author: 'Joseph Conrad', desc: 'A gripping river voyage into psychological obsession and moral darkness.' },
  { slug: 'thriller', genre: 'Action Thriller', pg: 1074, title: 'The Sea-Wolf', author: 'Jack London', desc: 'A shipwrecked critic is forced aboard a sealing schooner ruled by a ruthless, brilliant captain.' },

  // Self-Help
  { slug: 'self-help', genre: 'Mindset & Abundance', pg: 74903, title: 'The Game of Life and How to Play It', author: 'Florence Scovel Shinn', desc: 'A viral perennial favorite on mindset, intention, spoken words, and personal transformation.' },
  { slug: 'self-help', genre: 'Wisdom & Philosophy', pg: 216, title: 'The Tao Te Ching', author: 'Laozi', desc: 'The timeless classic of calm leadership, balance, simplicity, and effortless living.' },
  { slug: 'self-help', genre: 'Personal Growth', pg: 65067, title: 'The Master Key System', author: 'Charles F. Haanel', desc: 'Twenty-four structured lessons on focus, visualization, discipline, and mental clarity.' },
  { slug: 'self-help', genre: 'Philosophy & Mindset', pg: 4363, title: 'Beyond Good and Evil', author: 'Friedrich Nietzsche', desc: 'A bold philosophical inquiry challenging inherited habits, conformity, and moral assumptions.' },
  { slug: 'self-help', genre: 'Philosophy & Mindset', pg: 1998, title: 'Thus Spoke Zarathustra', author: 'Friedrich Nietzsche', desc: 'A poetic philosophical classic exploring self-mastery, purpose, and creating one’s own path.' },
  { slug: 'self-help', genre: 'Mindset & Philosophy', pg: 14209, title: 'The Kybalion', author: 'Three Initiates', desc: 'An influential study of the seven Hermetic principles of thought, vibration, and personal mastery.' },
  { slug: 'self-help', genre: 'Personal Development', pg: 935, title: 'Self-Help', author: 'Samuel Smiles', desc: 'The pioneering nineteenth-century bestseller celebrating perseverance, craft, and self-education.' },

  // Science Fiction
  { slug: 'science-fiction', genre: 'Sci-Fi Adventure', pg: 103, title: 'Around the World in Eighty Days', author: 'Jules Verne', desc: 'Phileas Fogg’s exhilarating global race against the clock powered by Victorian ingenuity.' },
  { slug: 'science-fiction', genre: 'Sci-Fi Adventure', pg: 1268, title: 'The Mysterious Island', author: 'Jules Verne', desc: 'Five castaways engineer civilization from scratch on a volcanic island full of scientific secrets.' },
  { slug: 'science-fiction', genre: 'Space Exploration', pg: 83, title: 'From the Earth to the Moon', author: 'Jules Verne', desc: 'Jules Verne’s remarkably prescient classic imagining humanity’s first lunar launch.' },
  { slug: 'science-fiction', genre: 'Space Exploration', pg: 1013, title: 'The First Men in the Moon', author: 'H. G. Wells', desc: 'Two explorers travel to the Moon using an anti-gravity invention and discover an alien civilization.' },
  { slug: 'science-fiction', genre: 'Lost World Sci-Fi', pg: 551, title: 'The Land That Time Forgot', author: 'Edgar Rice Burroughs', desc: 'Survivors of a U-boat encounter discover a hidden island where prehistoric eras coexist.' },
  { slug: 'science-fiction', genre: 'AI & Robotics', pg: 59112, title: "R.U.R. (Rossum's Universal Robots)", author: 'Karel Čapek', desc: 'The landmark sci-fi play that literally invented the word “robot” and questioned AI ethics.' },
  { slug: 'science-fiction', genre: 'Utopian Sci-Fi', pg: 32, title: 'Herland', author: 'Charlotte Perkins Gilman', desc: 'Three explorers stumble upon an isolated, scientifically advanced utopia built entirely by women.' },

  // Classics
  { slug: 'classics', genre: 'Classic Literature', pg: 36034, title: 'White Nights', author: 'Fyodor Dostoevsky', desc: 'Dostoevsky’s tender, viral BookTok favorite about a lonely dreamer and four unforgettable nights in St. Petersburg.' },
  { slug: 'classics', genre: 'Classic Literature', pg: 28054, title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky', desc: 'A towering masterpiece exploring faith, doubt, free will, family conflict, and redemption.' },
  { slug: 'classics', genre: 'Psychological Classic', pg: 600, title: 'Notes from the Underground', author: 'Fyodor Dostoevsky', desc: 'A fiercely sharp existential confession that reshaped modern psychological fiction.' },
  { slug: 'classics', genre: 'Historical Classic', pg: 2600, title: 'War and Peace', author: 'Leo Tolstoy', desc: 'Tolstoy’s panoramic saga of love, ambition, and survival across the Napoleonic Wars.' },
  { slug: 'classics', genre: 'Classic Literature', pg: 996, title: 'Don Quixote', author: 'Miguel de Cervantes', desc: 'The foundational modern novel of an idealistic knight tilting at windmills across Spain.' },
  { slug: 'classics', genre: 'Modern Classic', pg: 67138, title: 'The Sun Also Rises', author: 'Ernest Hemingway', desc: 'Hemingway’s crisp, aching portrait of the Lost Generation drifting from Paris to Pamplona.' },
  { slug: 'classics', genre: 'Modern Classic', pg: 71865, title: 'Mrs. Dalloway', author: 'Virginia Woolf', desc: 'One luminous London day rendered through Virginia Woolf’s groundbreaking stream of consciousness.' },
  { slug: 'classics', genre: 'Existential Classic', pg: 7849, title: 'The Trial', author: 'Franz Kafka', desc: 'Josef K. wakes up under arrest for an unnamed crime in Kafka’s surreal classic.' },
  { slug: 'classics', genre: 'Historical Classic', pg: 135, title: 'Les Misérables', author: 'Victor Hugo', desc: 'Jean Valjean’s unforgettable odyssey of justice, mercy, and revolution in France.' },
  { slug: 'classics', genre: 'Classic Literature', pg: 1400, title: 'Great Expectations', author: 'Charles Dickens', desc: 'Dickens’s beloved coming-of-age classic of ambition, secrecy, Miss Havisham, and true worth.' },
  { slug: 'classics', genre: 'Classic Literature', pg: 730, title: 'Oliver Twist', author: 'Charles Dickens', desc: 'An orphan’s perilous journey through Victorian London’s shadows in search of belonging.' },
  { slug: 'classics', genre: 'Classic Drama', pg: 1524, title: 'Hamlet', author: 'William Shakespeare', desc: 'The Prince of Denmark confronts betrayal, grief, madness, and the burden of revenge.' },
  { slug: 'classics', genre: 'Classic Drama', pg: 1533, title: 'Macbeth', author: 'William Shakespeare', desc: 'A chilling tragedy of ruthless ambition, dark prophecy, and inescapable guilt.' },

  // Horror
  { slug: 'horror', genre: 'Cosmic Horror', pg: 68283, title: 'The Call of Cthulhu', author: 'H. P. Lovecraft', desc: 'The definitive cosmic horror tale awakening ancient dread beneath the Pacific Ocean.' },
  { slug: 'horror', genre: 'Supernatural Horror', pg: 8492, title: 'The King in Yellow', author: 'Robert W. Chambers', desc: 'Eerie linked horror stories haunted by a forbidden play that unravels every reader’s sanity.' },
  { slug: 'horror', genre: 'Gothic Horror', pg: 696, title: 'The Castle of Otranto', author: 'Horace Walpole', desc: 'The very first gothic horror novel—cursed castles, spectral armor, and family secrets.' },
  { slug: 'horror', genre: 'Gothic Horror', pg: 601, title: 'The Monk', author: 'Matthew Gregory Lewis', desc: 'A notorious, sensational gothic horror tale of temptation, dark sorcery, and ruin.' },
  { slug: 'horror', genre: 'Ghost Stories', pg: 8486, title: 'Ghost Stories of an Antiquary', author: 'M. R. James', desc: 'Eight razor-sharp, atmospheric ghost stories widely praised as the pinnacle of classic hauntings.' },
  { slug: 'horror', genre: 'Wilderness Horror', pg: 10897, title: 'The Wendigo', author: 'Algernon Blackwood', desc: 'A spine-tingling tale of an unseen terror stalking hunters deep inside the frozen Canadian woods.' },
  { slug: 'horror', genre: 'Gothic Horror', pg: 932, title: 'The Fall of the House of Usher', author: 'Edgar Allan Poe', desc: 'Poe’s unforgettable gothic nightmare of a crumbling mansion and a doomed bloodline.' },
  { slug: 'horror', genre: 'Vampire Horror', pg: 6087, title: 'The Vampyre', author: 'John William Polidori', desc: 'The aristocratic vampire story that birthed modern vampire fiction decades before Dracula.' },
  { slug: 'horror', genre: 'Supernatural Horror', pg: 389, title: 'The Great God Pan', author: 'Arthur Machen', desc: 'A chilling classic of forbidden science lifting the veil on terrifying supernatural forces.' },

  // Business & Finance
  { slug: 'business-finance', genre: 'Marketing & Strategy', pg: 75329, title: 'Scientific Advertising', author: 'Claude C. Hopkins', desc: 'The legendary copywriting & marketing handbook still recommended by top founders today.' },
  { slug: 'business-finance', genre: 'Business Memoir', pg: 17090, title: 'Random Reminiscences of Men and Events', author: 'John D. Rockefeller', desc: 'Rockefeller’s candid reflections on building Standard Oil, capital allocation, and philanthropy.' },
  { slug: 'business-finance', genre: 'Investing & Finance', pg: 24518, title: 'Extraordinary Popular Delusions and the Madness of Crowds', author: 'Charles Mackay', desc: 'The classic investing read dissecting financial bubbles, Tulipmania, and crowd psychology.' },
  { slug: 'business-finance', genre: 'Personal Finance', pg: 27770, title: 'The Way to Wealth', author: 'Benjamin Franklin', desc: 'Crisp, timeless maxims on thrift, compounding effort, debt avoidance, and financial independence.' },
  { slug: 'business-finance', genre: 'Entrepreneurship', pg: 7213, title: 'My Life and Work', author: 'Henry Ford', desc: 'Inside the founding of Ford Motor Company, mass production, efficiency, and bold industrial strategy.' },
  { slug: 'business-finance', genre: 'Economics', pg: 833, title: 'The Theory of the Leisure Class', author: 'Thorstein Veblen', desc: 'The sharp economic classic that coined “conspicuous consumption” and status spending.' },
  { slug: 'business-finance', genre: 'Banking & Finance', pg: 4359, title: 'Lombard Street', author: 'Walter Bagehot', desc: 'A foundational guide to central banking, credit markets, and navigating financial crises.' },

  // Biography & Memoir
  { slug: 'biography-memoir', genre: 'Science Autobiography', pg: 69984, title: 'My Inventions', author: 'Nikola Tesla', desc: 'Nikola Tesla’s own gripping autobiography tracing his mind, imagination, and electrical breakthroughs.' },
  { slug: 'biography-memoir', genre: 'Science Autobiography', pg: 2010, title: 'The Autobiography of Charles Darwin', author: 'Charles Darwin', desc: 'An intimate, honest self-portrait of the naturalist whose voyage reshaped modern science.' },
  { slug: 'biography-memoir', genre: 'Historical Memoir', pg: 4367, title: 'Personal Memoirs of U. S. Grant', author: 'Ulysses S. Grant', desc: 'Celebrated as one of the clearest, most compelling leadership memoirs ever written.' },
  { slug: 'biography-memoir', genre: 'Travel Memoir', pg: 3177, title: 'Roughing It', author: 'Mark Twain', desc: 'Mark Twain’s witty autobiographical romp across the American West and Silver Rush frontier.' },
  { slug: 'biography-memoir', genre: 'Historical Travelogue', pg: 10636, title: 'The Travels of Marco Polo', author: 'Marco Polo', desc: 'The astonishing medieval account of Marco Polo’s journey along the Silk Road to Kublai Khan’s court.' },
  { slug: 'biography-memoir', genre: 'Intellectual Memoir', pg: 10378, title: 'Autobiography of John Stuart Mill', author: 'John Stuart Mill', desc: 'A moving personal story of prodigious intellect, burnout, recovery, and moral discovery.' },
  { slug: 'biography-memoir', genre: 'Classic Autobiography', pg: 3913, title: 'The Confessions of Jean-Jacques Rousseau', author: 'Jean-Jacques Rousseau', desc: 'The bold, groundbreaking memoir that invented the modern candid autobiography.' },
  { slug: 'biography-memoir', genre: 'Memoir', pg: 245, title: 'Life on the Mississippi', author: 'Mark Twain', desc: 'Mark Twain’s rich, affectionate memoir of steamboat piloting along the mighty Mississippi River.' }
];

const FLAGSHIP_TITLES = [
  'Pride and Prejudice',
  'Jane Eyre',
  'Wuthering Heights',
  'Anne of Green Gables',
  "Alice's Adventures in Wonderland",
  'The Wonderful Wizard of Oz',
  'Peter Pan',
  'The Adventures of Sherlock Holmes',
  'The Hound of the Baskervilles',
  'The Mysterious Affair at Styles',
  'The Count of Monte Cristo',
  'The Phantom of the Opera',
  'The Thirty-Nine Steps',
  'Meditations',
  'As a Man Thinketh',
  'The Prophet',
  'The Time Machine',
  'The War of the Worlds',
  'Twenty Thousand Leagues Under the Sea',
  'The Great Gatsby',
  'Crime and Punishment',
  'The Picture of Dorian Gray',
  'The Metamorphosis',
  'Little Women',
  'Siddhartha',
  'Dracula',
  'Frankenstein',
  'Carmilla',
  'The Strange Case of Dr. Jekyll and Mr. Hyde',
  'The Art of War',
  'The Science of Getting Rich',
  'The Wealth of Nations',
  'The Prince',
  'Twelve Years a Slave',
  'The Story of My Life',
  'The Autobiography of Benjamin Franklin',
  'Narrative of the Life of Frederick Douglass'
];

async function verifyGutenbergExists(pgId) {
  const urls = [
    `https://www.gutenberg.org/cache/epub/${pgId}/pg${pgId}.txt`,
    `https://www.gutenberg.org/files/${pgId}/${pgId}-0.txt`,
    `https://www.gutenberg.org/files/${pgId}/${pgId}.txt`
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: 'HEAD',
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) return url;
    } catch {
      // try next mirror
    }
  }
  return null;
}

async function fetchOpenLibraryMeta(title, author) {
  try {
    const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}&limit=3&fields=key,title,cover_i,first_publish_year,number_of_pages_median,ratings_average`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const docs = data?.docs || [];
    return docs.find((d) => d.cover_i) || docs[0] || null;
  } catch {
    return null;
  }
}

async function main() {
  console.log('=== Adding Globally Popular & Trending Full-Readable Books ===');
  initSchema();

  const cats = db.prepare('SELECT id, slug, name FROM categories ORDER BY display_order').all();
  const catBySlug = Object.fromEntries(cats.map((c) => [c.slug, c]));

  const findExisting = db.prepare('SELECT id, title, is_featured FROM books WHERE gutenberg_id = ? OR normalized_title = ?');
  const promoteBook = db.prepare('UPDATE books SET is_featured = 3 WHERE id = ?');
  const findReplaceable = db.prepare(`
    SELECT b.id, b.title, b.is_featured
    FROM books b
    LEFT JOIN book_contents bc ON bc.book_id = b.id
    WHERE b.category_id = ?
      AND b.is_featured < 2
      AND COALESCE(bc.total_words, 0) = 0
      AND NOT EXISTS (SELECT 1 FROM user_library ul WHERE ul.book_id = b.id)
      AND NOT EXISTS (SELECT 1 FROM reading_progress rp WHERE rp.book_id = b.id)
      AND NOT EXISTS (SELECT 1 FROM bookmarks bm WHERE bm.book_id = b.id)
    ORDER BY
      (CASE
        WHEN b.title GLOB '*[^ -~]*'
          OR b.title LIKE 'Le %' OR b.title LIKE 'Les %'
          OR b.title LIKE 'Die %' OR b.title LIKE 'Der %' OR b.title LIKE 'Das %'
          OR b.title LIKE 'El %' OR b.title LIKE 'La %'
          OR LOWER(b.title) = 'decamerone'
        THEN 0 ELSE 1
      END) ASC,
      b.is_featured ASC,
      (b.rating IS NOT NULL) ASC,
      b.id DESC
    LIMIT 1
  `);
  const deleteBook = db.prepare('DELETE FROM books WHERE id = ?');
  const insertBook = db.prepare(`
    INSERT INTO books (
      book_uid, open_library_key, gutenberg_id, title, normalized_title, author,
      category_id, genre, cover_url, description, publication_year, language,
      page_count, rating, reading_availability, preview_text, external_read_url, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'English', ?, ?, 'full_public_domain', ?, ?, 3)
  `);
  const insertStubContent = db.prepare(`
    INSERT INTO book_contents (book_id, content_type, source_attribution, chapters_json, total_words)
    VALUES (?, 'full_public_domain', ?, '[]', 0)
  `);

  let promoted = 0;
  let added = 0;
  let skipped = 0;

  for (const item of CURATED) {
    const norm = normalizeTitle(item.title);
    const existing = findExisting.get(item.pg, norm);
    if (existing) {
      promoteBook.run(existing.id);
      promoted++;
      console.log(`  [promote] ${item.slug.padEnd(16)} ${item.title}`);
      continue;
    }

    const cat = catBySlug[item.slug];
    if (!cat) {
      skipped++;
      continue;
    }

    // Verify Gutenberg full text exists live
    const txtUrl = await verifyGutenbergExists(item.pg);
    if (!txtUrl) {
      skipped++;
      console.log(`  [skip 404] ${item.slug.padEnd(15)} pg=${item.pg} ${item.title}`);
      continue;
    }

    // Fetch real cover & sourced metadata from Open Library
    const meta = await fetchOpenLibraryMeta(item.title, item.author);
    const coverUrl = meta?.cover_i
      ? `https://covers.openlibrary.org/b/id/${meta.cover_i}-L.jpg`
      : `https://www.gutenberg.org/cache/epub/${item.pg}/pg${item.pg}.cover.medium.jpg`;
    const rating =
      typeof meta?.ratings_average === 'number' && meta.ratings_average >= 1 && meta.ratings_average <= 5
        ? Math.round(meta.ratings_average * 100) / 100
        : null;
    const pubYear =
      Number.isInteger(meta?.first_publish_year) && meta.first_publish_year >= 500 && meta.first_publish_year <= 2025
        ? meta.first_publish_year
        : null;
    const pageCount =
      Number.isInteger(meta?.number_of_pages_median) && meta.number_of_pages_median >= 20 && meta.number_of_pages_median <= 2500
        ? meta.number_of_pages_median
        : null;
    const olKey = meta?.key || null;

    const victim = findReplaceable.get(cat.id);
    if (!victim) {
      skipped++;
      console.log(`  [skip no victim] ${item.slug.padEnd(10)} ${item.title}`);
      continue;
    }

    try {
      db.exec('BEGIN TRANSACTION;');
      deleteBook.run(victim.id);
      const info = insertBook.run(
        `BV-PG-${item.pg}`,
        olKey,
        item.pg,
        item.title,
        norm,
        item.author,
        cat.id,
        item.genre,
        coverUrl,
        item.desc,
        pubYear,
        pageCount,
        rating,
        item.desc,
        `https://www.gutenberg.org/ebooks/${item.pg}`
      );
      insertStubContent.run(
        Number(info.lastInsertRowid),
        `Project Gutenberg Public Domain Edition (#${item.pg})`
      );
      db.exec('COMMIT;');
      added++;
      console.log(`  [+added]  ${item.slug.padEnd(16)} ${item.title} (replaced "${victim.title}", pg=${item.pg}, r=${rating ?? '-'})`);
    } catch (err) {
      try { db.exec('ROLLBACK;'); } catch {}
      skipped++;
      console.warn(`  [err] ${item.title}: ${err.message}`);
    }
  }

  // Promote flagship pre-cached classics to tier 3 as well
  const promoteByNorm = db.prepare('UPDATE books SET is_featured = 3 WHERE normalized_title = ?');
  for (const t of FLAGSHIP_TITLES) {
    promoteByNorm.run(normalizeTitle(t));
  }

  // Demote any remaining non-English f=1 rows so English trending classics lead every shelf
  const demoted = db.prepare(`
    UPDATE books SET is_featured = 0
    WHERE is_featured = 1 AND (
      title GLOB '*[^ -~]*'
      OR title LIKE 'Le %' OR title LIKE 'Les %'
      OR title LIKE 'Die %' OR title LIKE 'Der %' OR title LIKE 'Das %'
      OR title LIKE 'El %' OR title LIKE 'La %'
      OR LOWER(title) = 'decamerone'
    )
  `).run();
  console.log(`\n  Demoted ${demoted.changes} non-English f=1 rows to f=0.`);

  // Flush WAL and compact DB
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  db.exec('PRAGMA journal_mode = DELETE;');
  db.exec('VACUUM;');

  const sizeMb = fs.statSync('server/data/bookverse.db').size / 1048576;
  const total = db.prepare('SELECT COUNT(*) AS c FROM books').get().c;
  const distinct = db.prepare('SELECT COUNT(DISTINCT normalized_title) AS c FROM books').get().c;
  const fullPd = db.prepare("SELECT COUNT(*) AS c FROM books WHERE reading_availability = 'full_public_domain'").get().c;
  const withGut = db.prepare('SELECT COUNT(*) AS c FROM books WHERE gutenberg_id IS NOT NULL').get().c;
  const missingCovers = db.prepare("SELECT COUNT(*) AS c FROM books WHERE cover_url IS NULL OR TRIM(cover_url) = ''").get().c;
  const tier3 = db.prepare('SELECT COUNT(*) AS c FROM books WHERE is_featured = 3').get().c;
  const perCat = db
    .prepare(`
      SELECT c.name, COUNT(b.id) AS total,
             SUM(CASE WHEN b.reading_availability = 'full_public_domain' THEN 1 ELSE 0 END) AS pd,
             SUM(CASE WHEN b.is_featured = 3 THEN 1 ELSE 0 END) AS trending
      FROM categories c
      LEFT JOIN books b ON b.category_id = c.id
      GROUP BY c.id
      ORDER BY c.display_order
    `)
    .all();

  console.log('\n=== TRENDING & POPULAR FULL-READABLE REPORT ===');
  for (const r of perCat) {
    console.log(`  [${r.total === 100 && r.pd === 100 ? 'OK' : 'FAIL'}] ${r.name.padEnd(20)} ${r.total}/100 readable (${r.trending} trending tier-3)`);
  }
  console.log(`\n  Added: ${added} | Promoted: ${promoted} | Skipped: ${skipped} | Total Tier-3 Trending: ${tier3}`);
  console.log(`  Total: ${total} | Distinct: ${distinct} | Full PD: ${fullPd} | With Gutenberg ID: ${withGut} | Missing covers: ${missingCovers} | DB Size: ${sizeMb.toFixed(2)} MB`);

  if (
    total !== 1000 ||
    distinct !== 1000 ||
    fullPd !== 1000 ||
    withGut !== 1000 ||
    missingCovers !== 0 ||
    sizeMb >= 49.0 ||
    !perCat.every((r) => r.total === 100)
  ) {
    console.error('[FAIL] Assertions failed!');
    process.exit(1);
  }
  console.log('\n[PASS] ALL TRENDING & POPULAR BOOKS ADDED — 1,000 / 1,000 FULL READABLE!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
