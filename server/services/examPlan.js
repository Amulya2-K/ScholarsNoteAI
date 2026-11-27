// "One day before the exam" planner. Pure function.
//
// Splits the hours the student has left across their weakest topics,
// then wraps that in a fixed cram rhythm:
//   triage -> deep revision of weak topics -> rapid-fire quiz
//   -> voice revision -> final recall sprint

const MIN_PER_TOPIC = 10;

function weightFor(topic) {
  switch (topic.status) {
    case "weak":
      return 3;
    case "unassessed":
      return 2; // unknown = risky
    case "developing":
      return 1.5;
    default:
      return 0.5; // strong: keep warm, don't waste time
  }
}

/**
 * @param {Array}  topics         from computeMastery().topics
 * @param {number} hoursAvailable total study time left (0.5 – 12)
 */
export function buildExamPlan(topics, hoursAvailable = 3) {
  const hours = Math.min(12, Math.max(0.5, Number(hoursAvailable) || 3));
  const totalMin = Math.round(hours * 60);

  // fixed-cost blocks
  const triage = Math.min(10, Math.round(totalMin * 0.05));
  const rapidQuiz = Math.min(25, Math.max(10, Math.round(totalMin * 0.15)));
  const voice = Math.min(20, Math.max(0, Math.round(totalMin * 0.1)));
  const sprint = Math.min(15, Math.max(5, Math.round(totalMin * 0.08)));

  const fixed = triage + rapidQuiz + voice + sprint;
  const topicBudget = Math.max(0, totalMin - fixed);

  const ordered = [...topics];
  const totalWeight = ordered.reduce((s, t) => s + weightFor(t), 0) || 1;

  // Not enough time to give every topic MIN_PER_TOPIC: drop the
  // strongest topics first and say so.
  const maxTopics = Math.max(1, Math.floor(topicBudget / MIN_PER_TOPIC));
  const included = ordered.slice(0, maxTopics);
  const skipped = ordered.slice(maxTopics);
  const includedWeight = included.reduce((s, t) => s + weightFor(t), 0) || totalWeight;

  const topicBlocks = included.map((t) => ({
    type: "revise",
    title: t.title,
    pageNumber: t.pageNumber,
    status: t.status,
    minutes: Math.max(
      MIN_PER_TOPIC,
      Math.round((topicBudget * weightFor(t)) / includedWeight)
    ),
    tip:
      t.status === "weak"
        ? "Read the cram sheet, then explain it out loud without looking."
        : t.status === "unassessed"
        ? "Not tested yet — skim, then check yourself in the rapid quiz."
        : t.status === "developing"
        ? "Focus on the definitions and the examples you missed."
        : "Quick skim only.",
  }));

  const blocks = [
    {
      type: "triage",
      title: "Triage: read your weak-topic list",
      minutes: triage,
      tip: "Know exactly what you will and won't cover tonight.",
    },
    ...topicBlocks,
    {
      type: "quiz",
      title: "Rapid-fire quiz on weak topics",
      minutes: rapidQuiz,
      tip: "Timed. Missed answers feed the final recall sprint.",
    },
    ...(voice > 0
      ? [
          {
            type: "voice",
            title: "Voice revision (eyes closed)",
            minutes: voice,
            tip: "Listen to the cram sheet while you rest your eyes.",
          },
        ]
      : []),
    {
      type: "sprint",
      title: "Final recall sprint",
      minutes: sprint,
      tip: "Re-read only what you got wrong. Then sleep.",
    },
  ];

  return {
    hours,
    totalMinutes: blocks.reduce((s, b) => s + b.minutes, 0),
    blocks,
    skippedTopics: skipped.map((t) => ({
      title: t.title,
      pageNumber: t.pageNumber,
    })),
  };
}
