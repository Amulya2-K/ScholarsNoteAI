// Topic mastery from quiz attempts. Pure functions, no DB access.
//
// A "topic" is a source page (pageNumber) because every question is
// generated from, and cites, one page of the notebook.

export const WEAK_BELOW = 0.5;
export const STRONG_AT = 0.75;

// Newer attempts count more: a student who failed a topic in round 1
// but nailed it in round 3 should no longer be shown as weak.
const DECAY = 0.4;

export function statusFor(accuracy, attempted) {
  if (!attempted) return "unassessed";
  if (accuracy < WEAK_BELOW) return "weak";
  if (accuracy < STRONG_AT) return "developing";
  return "strong";
}

/**
 * @param {Array} pages    [{pageNumber, title, keyConcept}]
 * @param {Array} attempts [{createdAt, answers:[{pageNumber, correct}]}]
 * @returns {{topics: Array, overall: number|null, trend: Array}}
 */
export function computeMastery(pages, attempts) {
  const sorted = [...attempts].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );
  const n = sorted.length;

  const stats = new Map();
  for (const p of pages) {
    stats.set(Number(p.pageNumber), {
      pageNumber: Number(p.pageNumber),
      title: p.title || `Page ${p.pageNumber}`,
      keyConcept: p.keyConcept || "",
      wCorrect: 0,
      wTotal: 0,
      attempted: 0,
      correct: 0,
    });
  }

  sorted.forEach((attempt, i) => {
    const weight = Math.pow(DECAY, n - 1 - i); // newest = 1
    for (const a of attempt.answers || []) {
      const s = stats.get(Number(a.pageNumber));
      if (!s) continue;
      s.wTotal += weight;
      s.attempted += 1;
      if (a.correct) {
        s.wCorrect += weight;
        s.correct += 1;
      }
    }
  });

  const topics = [...stats.values()].map((s) => {
    const accuracy = s.wTotal > 0 ? s.wCorrect / s.wTotal : 0;
    return {
      pageNumber: s.pageNumber,
      title: s.title,
      keyConcept: s.keyConcept,
      attempted: s.attempted,
      correct: s.correct,
      accuracy: Math.round(accuracy * 100),
      status: statusFor(accuracy, s.attempted),
    };
  });

  // weakest first; unassessed last (we know nothing yet)
  const rank = { weak: 0, developing: 1, unassessed: 2, strong: 3 };
  topics.sort(
    (a, b) =>
      rank[a.status] - rank[b.status] ||
      a.accuracy - b.accuracy ||
      a.pageNumber - b.pageNumber
  );

  const assessed = topics.filter((t) => t.attempted > 0);
  const overall = assessed.length
    ? Math.round(
        assessed.reduce((sum, t) => sum + t.accuracy, 0) / assessed.length
      )
    : null;

  const trend = sorted.map((a, i) => ({
    attempt: i + 1,
    kind: a.kind || "baseline",
    round: a.round || i + 1,
    percent: a.total ? Math.round((a.score / a.total) * 100) : 0,
    at: a.createdAt,
  }));

  return { topics, overall, trend };
}

/** Topics a targeted round should focus on. */
export function pickFocusTopics(topics, max = 5) {
  const weak = topics.filter((t) => t.status === "weak");
  const developing = topics.filter((t) => t.status === "developing");
  const unassessed = topics.filter((t) => t.status === "unassessed");
  return [...weak, ...developing, ...unassessed].slice(0, max);
}
