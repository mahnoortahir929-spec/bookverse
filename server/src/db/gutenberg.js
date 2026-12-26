import { countWords } from './utils.js';

const USER_AGENT = 'BookVerse-Digital-Library/1.0 (https://github.com/mahnoortahir929-spec/bookverse)';

export function stripGutenbergBoilerplate(raw = '') {
  let text = String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const startMatch = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (startMatch) {
    text = text.slice(startMatch.index + startMatch[0].length);
  }
  const endMatch = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (endMatch) {
    text = text.slice(0, endMatch.index);
  }
  text = text.replace(/^\s*(?:Produced by[^\n]*\n+|Transcribed by[^\n]*\n+|E-text prepared by[^\n]*\n+)+/i, '');
  return text.trim();
}

export function splitIntoChapters(cleanedText = '') {
  const lines = String(cleanedText).split('\n');
  const headingRegex = /^(?:CHAPTER|BOOK|PART|ACT|LETTER|CANTO|SECTION|VOLUME|STAVE|PROLOGUE|EPILOGUE|MEDITATION)\s+(?:[IVXLCDM]+|\d+|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE)\b[^\n]{0,80}$/i;
  const chapters = [];
  let currentTitle = 'Opening';
  let currentLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const prevBlank = i === 0 || lines[i - 1].trim() === '';
    if (prevBlank && line.length >= 3 && line.length <= 72 && headingRegex.test(line)) {
      const body = currentLines.join('\n').trim();
      if (countWords(body) >= 40) {
        chapters.push({ title: currentTitle, content: body });
      }
      currentTitle = line.replace(/\s+/g, ' ').replace(/\]+$/g, '').replace(/\.$/, '').trim();
      currentLines = [];
    } else {
      currentLines.push(lines[i]);
    }
  }

  const tail = currentLines.join('\n').trim();
  if (countWords(tail) >= 30) {
    chapters.push({ title: currentTitle, content: tail });
  }

  if (chapters.length <= 1 || chapters.some((c) => countWords(c.content) > 18000)) {
    const allParas = String(cleanedText)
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
    if (buf.length > 0) {
      rebuilt.push({ title: `Part ${partIdx}`, content: buf.join('\n\n') });
    }
    return rebuilt.slice(0, 120);
  }

  const filtered = chapters.filter((c) => countWords(c.content) >= 60);
  return filtered.length > 0 ? filtered.slice(0, 120) : chapters.slice(0, 120);
}

export async function fetchGutenbergFullText(gutenbergId) {
  const id = Number(gutenbergId);
  if (!Number.isInteger(id) || id <= 0) return null;

  const candidates = [
    `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
    `https://www.gutenberg.org/files/${id}/${id}-0.txt`,
    `https://www.gutenberg.org/files/${id}/${id}.txt`
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(18000)
      });
      if (!res.ok) continue;
      const raw = await res.text();
      if (!raw || raw.length < 600) continue;

      const cleaned = stripGutenbergBoilerplate(raw);
      const chapters = splitIntoChapters(cleaned);
      const totalWords = chapters.reduce((sum, ch) => sum + countWords(ch.content), 0);
      if (totalWords < 100) continue;

      return {
        chapters,
        totalWords,
        sourceAttribution: `Project Gutenberg Public Domain Edition (#${id})`
      };
    } catch {
      // try next mirror URL
    }
  }

  return null;
}
