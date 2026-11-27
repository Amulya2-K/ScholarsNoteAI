// Lightweight retrieval for the RAG tutor: BM25 over page summaries.
//
// Why BM25 and not embeddings (yet): a notebook is tens/hundreds of
// pages, retrieval has to be instant, free and work offline. Swap
// `retrieve` for an embedding search later without touching callers.

const STOPWORDS = new Set(
  (
    "a an the and or but if then of to in on at by for with from as is are was were be been being " +
    "it its this that these those i you he she we they what which who whom how why when where " +
    "do does did can could should would will shall may might must not no yes about into over under " +
    "me my your our their them his her there here also than so such very more most some any all"
  ).split(" ")
);

export function tokenize(text) {
  if (!text) return [];
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .map(stem)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

// Very small suffix stripper; enough to match "schedule/scheduling/scheduled".
function stem(w) {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function docText(p) {
  // title and key concept are repeated so they weigh more than body text
  return [
    p.title,
    p.title,
    p.keyConcept,
    p.keyConcept,
    ...(p.summaryPoints || []),
    p.originalContent,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * @param {string} query
 * @param {Array}  pages  [{pageNumber, title, keyConcept, summaryPoints, originalContent, ...}]
 * @param {Object} opts   { k, minScore }
 * @returns {Array} top pages, each with a `score`, best first
 */
export function retrieve(query, pages, opts = {}) {
  const { k = 4, minScore = 0.01 } = opts;
  const qTokens = [...new Set(tokenize(query))];
  if (qTokens.length === 0 || !pages?.length) return [];

  const docs = pages.map((p) => {
    const tokens = tokenize(docText(p));
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    return { page: p, tf, len: tokens.length };
  });

  const N = docs.length;
  const avgLen = docs.reduce((s, d) => s + d.len, 0) / N || 1;

  const df = new Map();
  for (const q of qTokens) {
    df.set(q, docs.filter((d) => d.tf.has(q)).length);
  }

  const k1 = 1.4;
  const b = 0.75;

  const scored = docs.map((d) => {
    let score = 0;
    for (const q of qTokens) {
      const f = d.tf.get(q) || 0;
      if (!f) continue;
      const n = df.get(q);
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * d.len) / avgLen));
    }
    return { ...d.page, score };
  });

  return scored
    .filter((p) => p.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/**
 * Follow-up questions ("what about its disadvantages?") have no
 * keywords of their own. Blend in the last user turn for retrieval.
 */
export function buildRetrievalQuery(message, history = []) {
  const lastUser = [...history]
    .reverse()
    .find((m) => m.sender === "user" || m.role === "user");
  const prev = lastUser ? lastUser.text || lastUser.content || "" : "";
  return tokenize(message).length >= 3 ? message : `${prev} ${message}`;
}
