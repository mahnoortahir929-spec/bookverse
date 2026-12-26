export function normalizeTitle(title = '') {
  return String(title)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function countWords(text = '') {
  const cleaned = String(text).trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function cleanChapterTitle(title = '') {
  return String(title)
    .replace(/\s+/g, ' ')
    .replace(/\]+$/g, '')
    .replace(/^\[+/g, '')
    .replace(/\.\s*\]+$/g, '')
    .replace(/\.+$/g, '')
    .trim();
}

function cleanParagraphText(raw = '') {
  return String(raw)
    .replace(/\[(?:Illustration|Footnote|Transcriber'?s?\s+Note|Frontispiece|Portrait|Picture)[^\]]*\]/gi, '')
    .replace(/\[\s*\]/g, '')
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function paginateChapters(chapters = [], wordsPerPage = 320) {
  const pages = [];
  let pageNumber = 1;

  for (let chapterIndex = 0; chapterIndex < chapters.length; chapterIndex++) {
    const chapter = chapters[chapterIndex];
    const title = cleanChapterTitle(chapter.title || `Chapter ${chapterIndex + 1}`) || `Chapter ${chapterIndex + 1}`;
    const rawContent = String(chapter.content || '').trim();
    if (!rawContent) continue;

    const paragraphs = rawContent
      .split(/\n{2,}/)
      .map(cleanParagraphText)
      .filter((p) => p && !/^[\[\]\s._-]+$/.test(p));

    if (paragraphs.length === 0) continue;

    let buffer = [];
    let bufferWords = 0;
    let isFirstPageOfChapter = true;

    for (const para of paragraphs) {
      const words = countWords(para);

      // Split extraordinarily long paragraphs so pages stay readable
      if (words > wordsPerPage * 1.35) {
        if (buffer.length > 0) {
          pages.push({
            pageNumber: pageNumber++,
            chapterIndex,
            chapterTitle: title,
            isChapterStart: isFirstPageOfChapter,
            paragraphs: buffer
          });
          buffer = [];
          bufferWords = 0;
          isFirstPageOfChapter = false;
        }
        const sentences = para.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [para];
        let chunk = '';
        let chunkWords = 0;
        for (const s of sentences) {
          const sw = countWords(s);
          if (chunkWords > 0 && chunkWords + sw > wordsPerPage) {
            pages.push({
              pageNumber: pageNumber++,
              chapterIndex,
              chapterTitle: title,
              isChapterStart: isFirstPageOfChapter,
              paragraphs: [chunk.trim()]
            });
            isFirstPageOfChapter = false;
            chunk = s;
            chunkWords = sw;
          } else {
            chunk += (chunk ? ' ' : '') + s.trim();
            chunkWords += sw;
          }
        }
        if (chunk.trim()) {
          buffer.push(chunk.trim());
          bufferWords += chunkWords;
        }
        continue;
      }

      if (bufferWords > 0 && bufferWords + words > wordsPerPage) {
        pages.push({
          pageNumber: pageNumber++,
          chapterIndex,
          chapterTitle: title,
          isChapterStart: isFirstPageOfChapter,
          paragraphs: buffer
        });
        buffer = [para];
        bufferWords = words;
        isFirstPageOfChapter = false;
      } else {
        buffer.push(para);
        bufferWords += words;
      }
    }

    if (buffer.length > 0) {
      pages.push({
        pageNumber: pageNumber++,
        chapterIndex,
        chapterTitle: title,
        isChapterStart: isFirstPageOfChapter,
        paragraphs: buffer
      });
    }
  }

  return pages;
}
