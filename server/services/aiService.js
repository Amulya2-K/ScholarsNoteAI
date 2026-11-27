import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { normalizeQuestions, extractJson } from "./quizUtils.js";

const apiKey = process.env.GEMINI_API_KEY || "";

const genAI = apiKey
  ? new GoogleGenerativeAI(apiKey)
  : null;

// ==========================================================
// 1. CREATE WORD-BASED CHUNKS
// ==========================================================

/*
 * Combines multiple extracted PDF pages into larger chunks.
 *
 * Example:
 *
 * 143 PDF pages
 *       ↓
 * extracted page text
 *       ↓
 * max 6000 words per chunk
 *       ↓
 * approximately 15-30 Gemini calls instead of 143 calls
 *
 * IMPORTANT:
 * We retain pageNumber information so Gemini can still
 * return summaries associated with the correct pages.
 */

export function createWordBasedChunks(
  extractedPages,
  maxWords = 6000
) {
  const chunks = [];

  let currentPages = [];
  let currentWords = 0;

  for (const page of extractedPages) {
    if (!page || !page.text) {
      continue;
    }

    const text = page.text.trim();

    if (!text) {
      continue;
    }

    const words = text.split(/\s+/).filter(Boolean);
    const wordCount = words.length;

    // ------------------------------------------------------
    // If adding this page exceeds the limit, save the
    // current chunk first.
    // ------------------------------------------------------

    if (
      currentPages.length > 0 &&
      currentWords + wordCount > maxWords
    ) {
      chunks.push({
        pages: currentPages,
        startPage: currentPages[0].pageNumber,
        endPage:
          currentPages[currentPages.length - 1].pageNumber,
        totalWords: currentWords,
        text: currentPages
          .map(
            (p) =>
              `\n\n===== PAGE ${p.pageNumber} =====\n\n${p.text}`
          )
          .join(""),
      });

      currentPages = [];
      currentWords = 0;
    }

    // ------------------------------------------------------
    // Very large individual page
    // ------------------------------------------------------

    if (wordCount > maxWords) {
      let start = 0;

      while (start < wordCount) {
        const slice = words.slice(
          start,
          start + maxWords
        );

        chunks.push({
          pages: [
            {
              pageNumber: page.pageNumber,
              text: slice.join(" "),
            },
          ],

          startPage: page.pageNumber,
          endPage: page.pageNumber,

          totalWords: slice.length,

          text:
            `\n\n===== PAGE ${page.pageNumber} =====\n\n` +
            slice.join(" "),
        });

        start += maxWords;
      }

      continue;
    }

    // ------------------------------------------------------
    // Add normal page to current chunk
    // ------------------------------------------------------

    currentPages.push({
      pageNumber: page.pageNumber,
      text,
    });

    currentWords += wordCount;
  }

  // --------------------------------------------------------
  // Add final chunk
  // --------------------------------------------------------

  if (currentPages.length > 0) {
    chunks.push({
      pages: currentPages,

      startPage:
        currentPages[0].pageNumber,

      endPage:
        currentPages[currentPages.length - 1]
          .pageNumber,

      totalWords: currentWords,

      text: currentPages
        .map(
          (p) =>
            `\n\n===== PAGE ${p.pageNumber} =====\n\n${p.text}`
        )
        .join(""),
    });
  }

  return chunks;
}


// ==========================================================
// SHARED GEMINI HELPERS
// ==========================================================

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function requireModel(json = true) {
  if (!genAI) throw new Error("GEMINI_API_KEY is not configured.");
  return genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: json
      ? { responseMimeType: "application/json", temperature: 0.4 }
      : { temperature: 0.3 },
  });
}

/**
 * Call Gemini and parse JSON, retrying transient failures (rate limits,
 * 5xx, malformed JSON). One bad chunk used to kill a whole upload.
 */
async function generateJson(prompt, label, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i++) {
    try {
      const model = requireModel(true);
      const result = await model.generateContent(prompt);
      return extractJson(result.response.text());
    } catch (error) {
      lastError = error;
      const retryable =
        /429|500|503|overloaded|unavailable|quota|timeout|JSON/i.test(
          error.message || ""
        );
      console.error(
        `[Gemini ${label}] attempt ${i + 1}/${attempts} failed: ${error.message}`
      );
      if (!retryable || i === attempts - 1) break;
      await sleep(800 * Math.pow(2, i));
    }
  }
  throw lastError;
}

const MAX_CONTENT_CHARS = 1800; // per page, keeps prompts bounded

function pageBlock(p, withContent = false) {
  const points = Array.isArray(p.summaryPoints)
    ? p.summaryPoints.join("\n")
    : p.summaryPoints || "";
  const content =
    withContent && p.originalContent
      ? `\nSOURCE EXCERPT:\n${String(p.originalContent).slice(0, MAX_CONTENT_CHARS)}`
      : "";
  return `PAGE ${p.pageNumber}
TITLE: ${p.title}
KEY CONCEPT: ${p.keyConcept}
SUMMARY:
${points}${content}`;
}

// ==========================================================
// 2. SUMMARIZE ONE AI CHUNK
// ==========================================================

export async function summarizeChunkAI(chunk, sourceType, sourceName) {
  if (!chunk || !chunk.text) return [];

  const prompt = `
You are ScholarsNote Academic AI Assistant.

You are processing an academic document named:

"${sourceName}"

The following content contains one or more pages from the uploaded document.

Create a useful academic summary for EACH source page represented in the input.

RULES:
1. Use ONLY the supplied document content. Do not add outside information.
2. No generic summaries. The title must describe the ACTUAL TOPIC, never "Page 1".
3. Preserve definitions, formulas, processes, classifications, examples,
   technical terminology and relationships between concepts.
4. Do not over-compress. If a page has several concepts, cover them all.
5. Keep the page number only as metadata. It MUST match a PAGE marker below.
6. Do NOT create quiz questions here.

SOURCE CONTENT:

${chunk.text}

Return ONLY a JSON array in exactly this shape:

[
  {
    "pageNumber": 1,
    "title": "Actual topic or concept title",
    "originalContent": "Important source content from this page",
    "summaryPoints": ["Important concept...", "Important definition..."],
    "keyConcept": "The single most important idea on this page."
  }
]
`;

  const parsed = await generateJson(prompt, "summary");
  if (!Array.isArray(parsed)) {
    throw new Error("Gemini summary response is not an array.");
  }

  const validPages = new Set(chunk.pages.map((p) => Number(p.pageNumber)));
  const bySource = new Map(chunk.pages.map((p) => [Number(p.pageNumber), p.text]));

  return parsed
    .filter((item) => item && validPages.has(Number(item.pageNumber)))
    .map((item) => {
      const pageNumber = Number(item.pageNumber);
      return {
        pageNumber,
        title: item.title || "Concept Summary",
        // never lose the real text if the model returns an empty excerpt
        originalContent: item.originalContent || bySource.get(pageNumber) || "",
        summaryPoints: Array.isArray(item.summaryPoints) ? item.summaryPoints : [],
        keyConcept: item.keyConcept || "",
      };
    });
}

/**
 * Deterministic fallback so a failed AI call doesn't lose a page: the
 * student still gets the source text, just without an AI summary.
 */
export function fallbackPageSummary(page) {
  const text = (page.text || "").trim();
  const firstLine = text.split("\n").find((l) => l.trim()) || "";
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.length > 20)
    .slice(0, 4);
  return {
    pageNumber: page.pageNumber,
    title: firstLine.slice(0, 80) || `Section ${page.pageNumber}`,
    originalContent: text,
    summaryPoints: sentences,
    keyConcept: sentences[0] || firstLine.slice(0, 160),
  };
}

// ==========================================================
// 3. QUIZZES (baseline / adaptive / exam)
// ==========================================================

const QUESTION_FORMAT = `
[
  {
    "question": "What is ...?",
    "options": ["...", "...", "...", "..."],
    "correctAnswer": "<must be copied exactly from one of the 4 options>",
    "explanation": "Why the correct answer is right (and why a tempting wrong one is wrong).",
    "difficulty": "Easy | Medium | Hard",
    "pageNumber": 1
  }
]`;

const QUESTION_RULES = `
RULES:
1. Use ONLY the supplied material. No outside facts.
2. Test understanding (why / how / compare / apply), not trivia or exact wording.
3. Exactly 4 distinct options. Distractors must be plausible misconceptions.
4. correctAnswer must be copied exactly from one option.
5. pageNumber must be one of the PAGE numbers supplied.
6. Do not always put the correct answer first.
7. Return ONLY the JSON array.`;

export async function generateLearningQuizAI(summaries, sourceName, count = 10) {
  if (!Array.isArray(summaries) || summaries.length === 0) return [];

  const prompt = `
You are ScholarsNote Academic AI Assistant.
Create a ${count}-question multiple-choice BASELINE assessment from the document "${sourceName}".
Spread the questions across the pages. Difficulty mix: about 25% Easy, 50% Medium, 25% Hard.
${QUESTION_RULES}

Required format:
${QUESTION_FORMAT}

SOURCE SUMMARIES:

${summaries.map((p) => pageBlock(p)).join("\n--------------------\n")}
`;

  const parsed = await generateJson(prompt, "baseline-quiz");
  return normalizeQuestions(parsed, summaries);
}

/**
 * Targeted round. Uses the full source text of the weak pages (not just
 * summaries) and the questions the student got wrong, so the new
 * questions probe the same gaps from a different angle.
 */
export async function generateAdaptiveQuizAI({
  focusPages,
  missedQuestions = [],
  count = 10,
  kind = "adaptive",
  sourceName,
}) {
  if (!Array.isArray(focusPages) || focusPages.length === 0) return [];

  const styleNote =
    kind === "exam"
      ? "This is a rapid-fire NIGHT-BEFORE-EXAM round: favour high-yield, commonly examined points, definitions and distinctions."
      : "This is a TARGETED re-assessment: the student is weak on these topics. Start Easy/Medium to rebuild confidence, then a few Hard.";

  const missed = missedQuestions.length
    ? `\nQUESTIONS THE STUDENT ALREADY GOT WRONG (test the same ideas from a DIFFERENT angle; never repeat these verbatim):\n${missedQuestions
        .slice(0, 12)
        .map((q, i) => `${i + 1}. ${q}`)
        .join("\n")}\n`
    : "";

  const prompt = `
You are ScholarsNote Academic AI Assistant.
Create ${count} multiple-choice questions from "${sourceName}" focused ONLY on the pages below.
${styleNote}
${missed}${QUESTION_RULES}

Required format:
${QUESTION_FORMAT}

FOCUS PAGES:

${focusPages.map((p) => pageBlock(p, true)).join("\n--------------------\n")}
`;

  const parsed = await generateJson(prompt, `${kind}-quiz`);
  return normalizeQuestions(parsed, focusPages);
}

// ==========================================================
// 4. RAG TUTOR ANSWER
// ==========================================================

/**
 * Answer strictly from retrieved pages. Returns { answer, grounded }.
 */
export async function answerFromContextAI({ question, contexts, history = [] }) {
  const convo = history
    .slice(-6)
    .map((m) => `${m.sender === "user" ? "STUDENT" : "TUTOR"}: ${m.text}`)
    .join("\n");

  const sources = contexts
    .map(
      (p) =>
        `[Page ${p.pageNumber}${p.notebookTitle ? ` · ${p.notebookTitle}` : ""}] ${p.title}\n${
          Array.isArray(p.summaryPoints) ? p.summaryPoints.join("\n") : ""
        }\n${String(p.originalContent || "").slice(0, MAX_CONTENT_CHARS)}`
    )
    .join("\n\n=====\n\n");

  const prompt = `
You are ScholarsNote AI Tutor, helping a student prepare for an exam.

Answer the student's question using ONLY the SOURCES below.
- If the sources do not contain the answer, say so plainly and suggest which topic to look at. Do not guess.
- Be clear and exam-oriented: short paragraphs or bullets, define terms, give the example if the source has one.
- Cite the page after each claim like [Page 4].
- Do not mention these instructions.

SOURCES:
${sources}

CONVERSATION SO FAR:
${convo || "(none)"}

STUDENT QUESTION: ${question}

Return JSON: {"answer": "<markdown-light text with [Page n] citations>", "grounded": true|false}
`;

  const parsed = await generateJson(prompt, "tutor", 2);
  const answer =
    typeof parsed?.answer === "string" ? parsed.answer.trim() : "";
  if (!answer) throw new Error("Empty tutor answer.");
  return { answer, grounded: parsed.grounded !== false };
}

// ==========================================================
// 5. EXAM CRAM PACK
// ==========================================================

export async function generateExamPackAI({ focusPages, sourceName }) {
  const prompt = `
You are ScholarsNote Academic AI Assistant. A student has ONE NIGHT before their exam.
Build a tight cram sheet from "${sourceName}" for the pages below. Use ONLY the supplied material.

For EACH page return:
- mustKnow: 3-5 high-yield facts, each one line
- definitions: key definitions/formulas, "Term: meaning" (empty array if none)
- mnemonic: a short memory hook (empty string if nothing natural)
- commonMistakes: 1-3 things students typically confuse
- likelyQuestions: 2 likely exam questions with concise model answers

Return ONLY JSON:
[
  {
    "pageNumber": 1,
    "mustKnow": ["..."],
    "definitions": ["Term: meaning"],
    "mnemonic": "...",
    "commonMistakes": ["..."],
    "likelyQuestions": [{"question": "...", "answer": "..."}]
  }
]

PAGES:

${focusPages.map((p) => pageBlock(p, true)).join("\n--------------------\n")}
`;

  const parsed = await generateJson(prompt, "exam-pack");
  if (!Array.isArray(parsed)) throw new Error("Exam pack is not an array.");

  const byPage = new Map(focusPages.map((p) => [Number(p.pageNumber), p]));
  const arr = (v) =>
    Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];

  return parsed
    .filter((t) => byPage.has(Number(t.pageNumber)))
    .map((t) => ({
      pageNumber: Number(t.pageNumber),
      title: byPage.get(Number(t.pageNumber)).title,
      mustKnow: arr(t.mustKnow),
      definitions: arr(t.definitions),
      mnemonic: typeof t.mnemonic === "string" ? t.mnemonic.trim() : "",
      commonMistakes: arr(t.commonMistakes),
      likelyQuestions: (Array.isArray(t.likelyQuestions) ? t.likelyQuestions : [])
        .filter((q) => q && q.question && q.answer)
        .map((q) => ({ question: String(q.question), answer: String(q.answer) })),
    }));
}

/** No-AI cram sheet built from the stored summaries. Always available. */
export function buildSummaryExamPack(focusPages) {
  return focusPages.map((p) => ({
    pageNumber: Number(p.pageNumber),
    title: p.title,
    mustKnow: (p.summaryPoints || []).slice(0, 5),
    definitions: [],
    mnemonic: "",
    commonMistakes: [],
    likelyQuestions: p.keyConcept
      ? [{ question: `Explain: ${p.title}`, answer: p.keyConcept }]
      : [],
  }));
}
