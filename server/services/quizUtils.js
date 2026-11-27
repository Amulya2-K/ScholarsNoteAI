// Pure helpers for turning raw Gemini output into safe quiz questions.
// Kept free of any I/O so they can be unit-tested.

const LETTERS = ["A", "B", "C", "D", "E", "F"];

/**
 * Resolve whatever the model gave us as the "correct answer" into an
 * option index. Handles: a number, "2", "B", "B)", "Option B", or the
 * option text itself. Returns -1 when it cannot be resolved.
 */
export function resolveCorrectIndex(correct, options) {
  if (!Array.isArray(options) || options.length === 0) return -1;

  if (typeof correct === "number" && Number.isInteger(correct)) {
    return correct >= 0 && correct < options.length ? correct : -1;
  }

  if (typeof correct !== "string") return -1;

  const raw = correct.trim();

  // exact option text (most reliable)
  const exact = options.findIndex((o) => String(o).trim() === raw);
  if (exact !== -1) return exact;

  // case-insensitive option text
  const ci = options.findIndex(
    (o) => String(o).trim().toLowerCase() === raw.toLowerCase()
  );
  if (ci !== -1) return ci;

  // "B", "B)", "b.", "Option B", "Answer: B"
  const letter = raw.match(/^(?:option|answer)?\s*:?\s*\(?([A-Fa-f])\)?[.)]?$/i);
  if (letter) {
    const idx = LETTERS.indexOf(letter[1].toUpperCase());
    if (idx >= 0 && idx < options.length) return idx;
  }

  // "2" -> index 2
  if (/^\d+$/.test(raw)) {
    const n = Number(raw);
    if (n >= 0 && n < options.length) return n;
  }

  return -1;
}

/** Fisher–Yates with an injectable RNG (so tests are deterministic). */
export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

function normDifficulty(d) {
  if (typeof d !== "string") return "Medium";
  const hit = DIFFICULTIES.find((x) => x.toLowerCase() === d.trim().toLowerCase());
  return hit || "Medium";
}

/**
 * Validate + normalise raw questions.
 *
 * @param {Array}  rawQuestions  parsed JSON from the model
 * @param {Array}  pages         [{pageNumber, title}] valid source pages
 * @param {Object} opts          { shuffleOptions, rng }
 */
export function normalizeQuestions(rawQuestions, pages = [], opts = {}) {
  const { shuffleOptions = true, rng = Math.random } = opts;
  if (!Array.isArray(rawQuestions)) return [];

  const titleByPage = new Map(
    pages.map((p) => [Number(p.pageNumber), p.title || ""])
  );
  const seen = new Set();
  const out = [];

  for (const q of rawQuestions) {
    if (!q || typeof q.question !== "string" || !q.question.trim()) continue;
    if (!Array.isArray(q.options)) continue;

    const options = q.options.map((o) => String(o).trim()).filter(Boolean);
    if (options.length !== 4) continue;
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) continue;

    const correctIdx = resolveCorrectIndex(q.correctAnswer, options);
    if (correctIdx === -1) continue;

    const key = q.question.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    let pageNumber = Number(q.pageNumber);
    if (!titleByPage.has(pageNumber)) {
      // model cited a page we never gave it: don't trust the citation
      pageNumber = pages.length === 1 ? Number(pages[0].pageNumber) : null;
    }

    let finalOptions = options;
    let finalCorrect = correctIdx;
    if (shuffleOptions) {
      const order = shuffle(options.map((_, i) => i), rng);
      finalOptions = order.map((i) => options[i]);
      finalCorrect = order.indexOf(correctIdx);
    }

    out.push({
      question: q.question.trim(),
      options: finalOptions,
      correctAnswer: finalCorrect,
      explanation: typeof q.explanation === "string" ? q.explanation.trim() : "",
      difficulty: normDifficulty(q.difficulty),
      pageNumber: pageNumber || null,
      topic: pageNumber ? titleByPage.get(pageNumber) || "" : "",
    });
  }

  return out;
}

/** Pull the first JSON array/object out of a model response. */
export function extractJson(text) {
  if (typeof text !== "string") throw new Error("Empty model response.");
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    /* fall through to bracket scan */
  }

  const start = cleaned.search(/[[{]/);
  if (start === -1) throw new Error("Model did not return JSON.");
  const open = cleaned[start];
  const close = open === "[" ? "]" : "}";
  const end = cleaned.lastIndexOf(close);
  if (end <= start) throw new Error("Model returned truncated JSON.");
  return JSON.parse(cleaned.slice(start, end + 1));
}
