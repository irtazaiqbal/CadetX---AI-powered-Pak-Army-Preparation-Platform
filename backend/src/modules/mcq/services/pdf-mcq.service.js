const fs = require('fs');
const crypto = require('crypto');

// pdf.js looks for browser canvas classes at load time and prints a warning when running in Node.
// Text extraction does not render anything, so harmless stand-ins keep the terminal clean.
globalThis.DOMMatrix = globalThis.DOMMatrix || class DOMMatrix {};
globalThis.Path2D = globalThis.Path2D || class Path2D {};
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

const { validateMCQ } = require('../validators/mcq.validator');

const ANSWER_KEY_HEADER = /^(?:answer\s*key|answers|correct\s*answers)\s*:?\s*(.*)$/i;
const EXPLANATION_HEADER = /^(?:explanations?|solutions?)\s*:?\s*$/i;
const QUESTION_PATTERN = /^\s*(?:Q(?:uestion)?\s*\.?\s*)?(\d{1,4})\s*[.)]\s*(.+)$/i;
const OPTION_PATTERN = /^\s*\(?([A-D])\s*[).:]\s*(.+)$/i;
// "Page 3", "3 / 10", "- 3 -" and similar running headers/footers.
const PAGE_NOISE = /^[-–—\s]*(?:page\s*)?\d+(?:\s*(?:of|\/)\s*\d+)?[-–—\s]*$/i;

function normalizeLine(line) {
  return line
    .replace(/ /g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

// Rebuilds readable lines from pdf.js text fragments (grouped by vertical position, ordered left to right).
function reconstructPageText(items) {
  const fragments = items
    .filter(item => item.str && item.str.trim())
    .map(item => ({
      x: item.transform[4],
      y: item.transform[5],
      width: item.width || 0,
      height: item.height || Math.abs(item.transform[3]) || 10,
      text: item.str
    }))
    .sort((a, b) => b.y - a.y);

  // Fragments whose baselines are within a few points belong to the same visual line.
  const lines = [];
  for (const fragment of fragments) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - fragment.y) <= 3) last.items.push(fragment);
    else lines.push({ y: fragment.y, items: [fragment] });
  }

  return lines.map(line => {
    const ordered = line.items.sort((a, b) => a.x - b.x);
    let text = '';
    let previousEnd = null;
    for (const fragment of ordered) {
      if (previousEnd !== null) {
        const gap = fragment.x - previousEnd;
        if (gap > Math.max(1, fragment.height * 0.15) && !/\s$/.test(text)) text += ' ';
      }
      text += fragment.text;
      previousEnd = fragment.x + fragment.width;
    }
    return text.trim();
  });
}

function parseAnswerKey(keyLines) {
  const answers = new Map();

  for (const line of keyLines) {
    const text = normalizeLine(line);
    if (EXPLANATION_HEADER.test(text)) break;

    const matches = text.matchAll(/(?:^|[\s,;])(\d+)\s*[-.:)]\s*\(?([A-D])\)?(?=$|[\s,;.])/gi);
    for (const match of matches) answers.set(match[1], match[2].toUpperCase());
  }

  return answers;
}

// "A. foo B. bar C. baz D. qux" on one line -> four separate option lines.
function splitInlineOptions(line) {
  if (!/^\s*\(?A\s*[).:]/.test(line)) return [line];

  const markers = [...line.matchAll(/(?:^|\s)\(?([A-D])\s*[).:]\s+/g)];
  const letters = markers.map(m => m[1]);
  const ascending = letters.length >= 2 && letters.every((letter, i) => letter === 'ABCD'[i]);
  if (!ascending) return [line];

  return markers.map((marker, i) => {
    const start = marker.index;
    const end = i + 1 < markers.length ? markers[i + 1].index : line.length;
    return line.slice(start, end).trim();
  });
}

function parseQuestions(lines, answerKey) {
  const parsed = [];
  let current = null;

  function saveCurrent() {
    if (!current) return;

    current.questionText = current.questionText.trim();
    current.options = current.options.map(option => ({ key: option.key, text: option.text.trim() }));
    current.correctAnswer = answerKey.get(current.originalQuestionNumber) || null;
    current.source = {
      pageNumber: current.pageNumber,
      originalQuestionNumber: current.originalQuestionNumber
    };
    delete current.pageNumber;

    current.validation = validateMCQ(current);
    parsed.push(current);
    current = null;
  }

  for (const { text, page } of lines) {
    for (const piece of splitInlineOptions(text)) {
      const questionMatch = piece.match(QUESTION_PATTERN);
      const optionMatch = piece.match(OPTION_PATTERN);

      // Question lines start with a number (or "Q"), option lines with A-D, so the two never collide.
      if (questionMatch) {
        saveCurrent();
        current = {
          questionText: questionMatch[2],
          options: [],
          correctAnswer: null,
          originalQuestionNumber: questionMatch[1],
          pageNumber: page
        };
        continue;
      }

      if (!current) continue;

      if (optionMatch) {
        const key = optionMatch[1].toUpperCase();
        if (current.options.some(option => option.key === key)) {
          current.validationIssue = 'Duplicate option label detected.';
        } else {
          current.options.push({ key, text: optionMatch[2] });
        }
        continue;
      }

      // Wrapped text belongs to the last option, or to the question if no option has started yet.
      if (current.options.length > 0) {
        current.options[current.options.length - 1].text += ' ' + piece;
      } else {
        current.questionText += ' ' + piece;
      }
    }
  }

  saveCurrent();
  return parsed;
}

function calculateHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', data => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

async function readPdfLines(filePath) {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const pdf = await pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    isEvalSupported: false,
    verbosity: 0
  }).promise;

  const lines = [];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      for (const raw of reconstructPageText(content.items)) {
        const text = normalizeLine(raw);
        if (text && !PAGE_NOISE.test(text)) lines.push({ text, page: pageNumber });
      }
    }
    return { totalPages: pdf.numPages, lines };
  } finally {
    await pdf.destroy();
  }
}

async function extractMCQs(filePath) {
  const { totalPages, lines } = await readPdfLines(filePath);

  // Everything before the "Answer Key" heading is questions; everything after is the key.
  const keyIndex = lines.findIndex(line => ANSWER_KEY_HEADER.test(line.text));
  const questionLines = keyIndex === -1 ? lines : lines.slice(0, keyIndex);
  const keyLines = [];
  if (keyIndex !== -1) {
    const remainder = lines[keyIndex].text.match(ANSWER_KEY_HEADER)[1];
    if (remainder) keyLines.push(remainder);
    keyLines.push(...lines.slice(keyIndex + 1).map(line => line.text));
  }

  const mcqs = parseQuestions(questionLines, parseAnswerKey(keyLines));

  return { totalPages, totalMCQs: mcqs.length, mcqs };
}

module.exports = { extractMCQs, calculateHash, parseQuestions, parseAnswerKey, splitInlineOptions };
