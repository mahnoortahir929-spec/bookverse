import assert from 'node:assert/strict';

const BASE = process.env.API_URL || 'http://127.0.0.1:5000';

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function run() {
  console.log(`Testing BookVerse API at ${BASE}...`);

  // 1. Health
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.totalBooks, 1000, 'expected 1000 books');
  assert.equal(health.body.totalCategories, 10, 'expected 10 categories');
  console.log('  [PASS] /api/health -> 1000 books, 10 categories');

  // 2. Categories
  const cats = await req('/api/categories');
  assert.equal(cats.status, 200);
  assert.equal(cats.body.categories.length, 10);
  for (const c of cats.body.categories) {
    assert.equal(c.book_count, 100, `category ${c.name} should have 100 books`);
  }
  console.log('  [PASS] /api/categories -> 10 categories × 100 books each');

  // 3. Pagination & filtering
  const all = await req('/api/books?page=1&limit=40');
  assert.equal(all.status, 200);
  assert.equal(all.body.total, 1000);
  assert.equal(all.body.books.length, 40);

  const fantasy = await req('/api/books?category=fantasy&page=1&limit=40');
  assert.equal(fantasy.status, 200);
  assert.equal(fantasy.body.total, 100);
  assert.ok(fantasy.body.books.every((b) => b.category_slug === 'fantasy'));
  console.log('  [PASS] /api/books pagination & category filtering');

  // 4. Global search
  const search = await req('/api/books/search?q=sherlock');
  assert.equal(search.status, 200);
  assert.ok(search.body.total >= 1);
  assert.equal(search.body.books[0].category_name, 'Mystery');
  console.log(`  [PASS] /api/books/search?q=sherlock -> found "${search.body.books[0].title}" (${search.body.books[0].category_name})`);

  // 5. Public-domain full content
  const sherlockId = search.body.books[0].id;
  const content = await req(`/api/books/${sherlockId}/content`);
  assert.equal(content.status, 200);
  assert.equal(content.body.content_type, 'full_public_domain');
  assert.ok(content.body.totalPages > 40, 'expected full book pagination');
  assert.ok(content.body.total_words > 20000, 'expected full book word count');
  console.log(`  [PASS] /api/books/${sherlockId}/content -> ${content.body.total_words.toLocaleString()} words, ${content.body.totalPages} pages`);

  // 6. Auth login (Reader) + preferences + library + progress + bookmarks
  const readerLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@bookverse.app', password: 'Reader123!' })
  });
  assert.equal(readerLogin.status, 200);
  const readerToken = readerLogin.body.token;
  const authH = { 'Content-Type': 'application/json', Authorization: `Bearer ${readerToken}` };

  const prefs = await req('/api/auth/preferences', {
    method: 'PATCH',
    headers: authH,
    body: JSON.stringify({ fontSize: 19, theme: 'sepia' })
  });
  assert.equal(prefs.status, 200);
  assert.equal(prefs.body.preferences.theme, 'sepia');

  // Restore light theme after verifying
  await req('/api/auth/preferences', {
    method: 'PATCH',
    headers: authH,
    body: JSON.stringify({ fontSize: 18, theme: 'light' })
  });

  // Library toggle on a book
  const targetBookId = fantasy.body.books[10].id;
  const libAdd = await req(`/api/library/${targetBookId}`, { method: 'POST', headers: authH });
  assert.equal(libAdd.status, 201);
  const libGet = await req('/api/library', { headers: authH });
  assert.ok(libGet.body.ids.includes(targetBookId));
  const libDel = await req(`/api/library/${targetBookId}`, { method: 'DELETE', headers: authH });
  assert.equal(libDel.status, 200);

  // Progress save
  const prog = await req(`/api/progress/${sherlockId}`, {
    method: 'PUT',
    headers: authH,
    body: JSON.stringify({ currentPage: 12, totalPages: content.body.totalPages })
  });
  assert.equal(prog.status, 200);
  assert.equal(prog.body.progress.current_page, 12);

  // Bookmark add & delete
  const bmAdd = await req('/api/bookmarks', {
    method: 'POST',
    headers: authH,
    body: JSON.stringify({ bookId: sherlockId, pageNumber: 12, note: 'API test note' })
  });
  assert.equal(bmAdd.status, 201);
  const bmDel = await req(`/api/bookmarks/${bmAdd.body.bookmark.id}`, { method: 'DELETE', headers: authH });
  assert.equal(bmDel.status, 200);
  console.log('  [PASS] Reader auth, preferences, library, progress, bookmarks');

  // 7. Admin login + stats + CRUD + content + cover upload + cleanup
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@bookverse.app', password: 'Admin123!' })
  });
  assert.equal(adminLogin.status, 200);
  const adminH = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminLogin.body.token}` };

  const stats = await req('/api/admin/stats', { headers: adminH });
  assert.equal(stats.status, 200);
  assert.equal(stats.body.totalBooks, 1000);

  // Upload test 1x1 PNG cover
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const fd = new FormData();
  fd.append('cover', new Blob([pngBytes], { type: 'image/png' }), 'test-cover.png');
  const uploadRes = await fetch(`${BASE}/api/admin/upload-cover`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminLogin.body.token}` },
    body: fd
  });
  const uploadBody = await uploadRes.json();
  assert.equal(uploadRes.status, 201);
  assert.ok(uploadBody.coverUrl.startsWith('/uploads/covers/'));

  const createRes = await req('/api/admin/books', {
    method: 'POST',
    headers: adminH,
    body: JSON.stringify({
      title: 'Temporary Verification Volume',
      author: 'Test Archivist',
      category_id: stats.body.categories[0].id,
      genre: 'Test Genre',
      cover_url: uploadBody.coverUrl,
      description: 'Temporary book inserted by API verification script.',
      publication_year: 2026,
      reading_availability: 'authorized_preview'
    })
  });
  assert.equal(createRes.status, 201);
  const createdId = createRes.body.book.id;

  const editRes = await req(`/api/admin/books/${createdId}`, {
    method: 'PUT',
    headers: adminH,
    body: JSON.stringify({ genre: 'Updated Subgenre' })
  });
  assert.equal(editRes.status, 200);
  assert.equal(editRes.body.book.genre, 'Updated Subgenre');

  const contentEdit = await req(`/api/admin/books/${createdId}/content`, {
    method: 'PUT',
    headers: adminH,
    body: JSON.stringify({
      source_attribution: 'Test Suite',
      chapters: [{ title: 'Preview', content: 'Verified reading content update.' }]
    })
  });
  assert.equal(contentEdit.status, 200);

  const delRes = await req(`/api/admin/books/${createdId}`, { method: 'DELETE', headers: adminH });
  assert.equal(delRes.status, 200);

  // Confirm exact 1,000 books restored
  const finalHealth = await req('/api/health');
  assert.equal(finalHealth.body.totalBooks, 1000);
  console.log('  [PASS] Admin stats, upload-cover, create, edit, content update, delete (1,000 books intact)');

  console.log('\nALL API INTEGRATION TESTS PASSED.');
}

run().catch((err) => {
  console.error('\n[FAIL]', err.message);
  process.exit(1);
});
