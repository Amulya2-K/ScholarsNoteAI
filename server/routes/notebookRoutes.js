import express from "express";
import mongoose from "mongoose";

import Notebook from "../models/Notebook.js";
import PageSummary from "../models/PageSummary.js";
import Quiz from "../models/Quiz.js";
import Attempt from "../models/Attempt.js";
import Note from "../models/Note.js";
import Project from "../models/Project.js";
import ExamPack from "../models/ExamPack.js";
import authMiddleware from "../middleware/authMiddleware.js";

import { computeMastery, pickFocusTopics } from "../services/mastery.js";
import { retrieve, buildRetrievalQuery } from "../services/retrieval.js";
import { buildExamPlan } from "../services/examPlan.js";
import {
  generateLearningQuizAI,
  generateAdaptiveQuizAI,
  answerFromContextAI,
  generateExamPackAI,
  buildSummaryExamPack,
} from "../services/aiService.js";

const router = express.Router();
const isId = (v) => mongoose.isValidObjectId(v);

// ==========================================
// HELPERS
// ==========================================

/** Loads a notebook the caller owns, or sends the 404 itself. */
async function ownedNotebook(req, res) {
  const { notebookId } = req.params;
  if (!isId(notebookId)) {
    res.status(404).json({ message: "Notebook not found or access denied." });
    return null;
  }
  const notebook = await Notebook.findOne({
    _id: notebookId,
    userId: req.userId,
  });
  if (!notebook) {
    res.status(404).json({ message: "Notebook not found or access denied." });
    return null;
  }
  return notebook;
}

/** Quiz as sent to the browser: no answers, no explanations. */
function toClientQuiz(quiz) {
  return {
    _id: quiz._id,
    kind: quiz.kind,
    round: quiz.round,
    focusTopics: quiz.focusTopics,
    createdAt: quiz.createdAt,
    questions: quiz.questions.map((q) => ({
      _id: q._id,
      question: q.question,
      options: q.options,
      difficulty: q.difficulty,
      topic: q.topic,
      pageNumber: q.pageNumber,
    })),
  };
}

async function masteryFor(notebookId, userId) {
  const [pages, attempts] = await Promise.all([
    PageSummary.find({ notebookId }).sort({ pageNumber: 1 }).lean(),
    Attempt.find({ notebookId, userId }).sort({ createdAt: 1 }).lean(),
  ]);
  return { pages, attempts, mastery: computeMastery(pages, attempts) };
}

const asyncRoute = (fn) => (req, res) =>
  fn(req, res).catch((error) => {
    console.error(`[${req.method} ${req.originalUrl}]`, error);
    res.status(500).json({ message: error.message || "Server error." });
  });

// ==========================================
// GET ALL NOTEBOOKS FOR A PROJECT (with real progress stats)
// ==========================================

router.get(
  "/project/:projectId",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const { projectId } = req.params;

    if (!isId(projectId)) {
      return res
        .status(404)
        .json({ message: "Project not found or access denied." });
    }

    const project = await Project.findOne({
      _id: projectId,
      userId: req.userId,
    });

    if (!project) {
      return res
        .status(404)
        .json({ message: "Project not found or access denied." });
    }

    const notebooks = await Notebook.find({
      projectId,
      userId: req.userId,
    })
      .sort({ updatedAt: -1 })
      .lean();

    const ids = notebooks.map((n) => n._id);
    const attempts = await Attempt.find({
      notebookId: { $in: ids },
      userId: req.userId,
    })
      .sort({ createdAt: 1 })
      .select("notebookId score total createdAt")
      .lean();

    const stats = new Map();
    for (const a of attempts) {
      const key = String(a.notebookId);
      const s = stats.get(key) || { count: 0, latest: null };
      s.count += 1;
      s.latest = a.total ? Math.round((a.score / a.total) * 100) : 0;
      stats.set(key, s);
    }

    res.json(
      notebooks.map((n) => ({
        ...n,
        attempts: stats.get(String(n._id))?.count || 0,
        latestScore: stats.get(String(n._id))?.latest ?? null,
      }))
    );
  })
);

// ==========================================
// CREATE NOTEBOOK (empty shell; normally created by /upload/process)
// ==========================================

router.post(
  "/",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const { projectId, title, unit, sourceName, sourceType } = req.body;

    if (!projectId || !title) {
      return res.status(400).json({
        message: "Project ID and notebook title are required.",
      });
    }
    if (!isId(projectId)) {
      return res
        .status(404)
        .json({ message: "Project not found or access denied." });
    }

    const project = await Project.findOne({
      _id: projectId,
      userId: req.userId,
    });
    if (!project) {
      return res
        .status(404)
        .json({ message: "Project not found or access denied." });
    }

    const notebook = await Notebook.create({
      projectId,
      userId: req.userId,
      title: title.trim(),
      unit: unit || "Unit 01",
      sourceName: sourceName || "Material.pdf",
      sourceType: sourceType === "ppt" ? "ppt" : "pdf",
      totalPages: 0,
    });

    res.status(201).json(notebook);
  })
);

// ==========================================
// COMPLETE NOTEBOOK DETAILS
// ==========================================

router.get(
  "/:notebookId/details",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const notebookId = notebook._id;

    const [{ pages, mastery }, quizzes, notes] = await Promise.all([
      masteryFor(notebookId, req.userId),
      Quiz.find({ notebookId, userId: req.userId }).sort({ createdAt: 1 }),
      Note.find({ notebookId, userId: req.userId }).sort({ createdAt: -1 }),
    ]);

    res.json({
      notebook,
      pages,
      quizzes: quizzes.map(toClientQuiz),
      mastery,
      notes,
    });
  })
);

// ==========================================
// MODE 1 — LEARN: baseline -> analyse -> targeted rounds
// ==========================================

// (Re)generate the baseline assessment, e.g. if it failed at upload time.
router.post(
  "/:notebookId/quiz/baseline",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const existing = await Quiz.findOne({
      notebookId: notebook._id,
      userId: req.userId,
      kind: "baseline",
    });
    if (existing) return res.json(toClientQuiz(existing));

    const pages = await PageSummary.find({ notebookId: notebook._id })
      .sort({ pageNumber: 1 })
      .lean();
    if (!pages.length) {
      return res.status(400).json({ message: "This notebook has no pages yet." });
    }

    const questions = await generateLearningQuizAI(pages, notebook.sourceName);
    if (!questions.length) {
      return res
        .status(502)
        .json({ message: "The AI returned no usable questions. Try again." });
    }

    const quiz = await Quiz.create({
      notebookId: notebook._id,
      userId: req.userId,
      kind: "baseline",
      round: 1,
      questions,
    });
    res.status(201).json(toClientQuiz(quiz));
  })
);

// Grade server-side, store the attempt, return review + fresh mastery.
router.post(
  "/:notebookId/quizzes/:quizId/submit",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const { quizId } = req.params;
    if (!isId(quizId)) {
      return res.status(404).json({ message: "Quiz not found." });
    }
    const quiz = await Quiz.findOne({
      _id: quizId,
      notebookId: notebook._id,
      userId: req.userId,
    });
    if (!quiz) return res.status(404).json({ message: "Quiz not found." });

    const given = req.body?.answers;
    if (!given || typeof given !== "object") {
      return res.status(400).json({ message: "answers is required." });
    }

    const answers = quiz.questions.map((q) => {
      const raw = given[String(q._id)];
      const selected =
        Number.isInteger(raw) && raw >= 0 && raw < q.options.length ? raw : null;
      return {
        questionId: String(q._id),
        selected,
        correct: selected === q.correctAnswer,
        pageNumber: q.pageNumber,
        topic: q.topic,
        difficulty: q.difficulty,
      };
    });

    const score = answers.filter((a) => a.correct).length;

    const attempt = await Attempt.create({
      notebookId: notebook._id,
      userId: req.userId,
      quizId: quiz._id,
      kind: quiz.kind,
      round: quiz.round,
      score,
      total: answers.length,
      answers,
    });

    const { mastery } = await masteryFor(notebook._id, req.userId);

    res.status(201).json({
      attempt: {
        _id: attempt._id,
        score,
        total: answers.length,
        percent: answers.length ? Math.round((score / answers.length) * 100) : 0,
      },
      review: quiz.questions.map((q, i) => ({
        questionId: String(q._id),
        selected: answers[i].selected,
        correctAnswer: q.correctAnswer,
        correct: answers[i].correct,
        explanation: q.explanation,
      })),
      mastery,
    });
  })
);

// Build the next targeted round from the student's weak topics.
router.post(
  "/:notebookId/quiz/adaptive",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const kind = req.body?.kind === "exam" ? "exam" : "adaptive";
    const count = Math.min(15, Math.max(5, Number(req.body?.count) || 10));

    const { pages, attempts, mastery } = await masteryFor(
      notebook._id,
      req.userId
    );

    if (kind === "adaptive" && attempts.length === 0) {
      return res.status(400).json({
        message:
          "Take the baseline assessment first so we can find your weak topics.",
      });
    }

    let focus = pickFocusTopics(mastery.topics, kind === "exam" ? 6 : 5);
    let strongEverywhere = false;
    if (focus.length === 0) {
      // nothing weak/unassessed: challenge round on the least-secure topics
      strongEverywhere = true;
      focus = [...mastery.topics].sort((a, b) => a.accuracy - b.accuracy).slice(0, 3);
    }
    const focusNums = new Set(focus.map((t) => t.pageNumber));
    const focusPages = pages.filter((p) => focusNums.has(p.pageNumber));

    // Questions the student got wrong, so new ones probe the same gaps.
    const missedIds = new Set(
      attempts.flatMap((a) =>
        a.answers.filter((x) => !x.correct).map((x) => x.questionId)
      )
    );
    const priorQuizzes = await Quiz.find({
      notebookId: notebook._id,
      userId: req.userId,
    }).lean();
    const missedQuestions = priorQuizzes
      .flatMap((q) => q.questions)
      .filter((q) => missedIds.has(String(q._id)) && focusNums.has(q.pageNumber))
      .map((q) => q.question);

    const questions = await generateAdaptiveQuizAI({
      focusPages,
      missedQuestions,
      count,
      kind,
      sourceName: notebook.sourceName,
    });

    if (!questions.length) {
      return res
        .status(502)
        .json({ message: "The AI returned no usable questions. Try again." });
    }

    const round = priorQuizzes.reduce((m, q) => Math.max(m, q.round || 1), 0) + 1;

    const quiz = await Quiz.create({
      notebookId: notebook._id,
      userId: req.userId,
      kind,
      round,
      focusTopics: focus.map((t) => t.title),
      questions,
    });

    res.status(201).json({
      quiz: toClientQuiz(quiz),
      focus: focus.map((t) => ({
        pageNumber: t.pageNumber,
        title: t.title,
        status: t.status,
        accuracy: t.accuracy,
      })),
      strongEverywhere,
    });
  })
);

// ==========================================
// NOTES
// ==========================================

router.post(
  "/:notebookId/notes",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const text = String(req.body?.text || "").trim();
    if (!text) return res.status(400).json({ message: "Note text is required." });
    if (text.length > 4000) {
      return res.status(400).json({ message: "Note is too long (max 4000 chars)." });
    }

    const note = await Note.create({
      notebookId: notebook._id,
      userId: req.userId,
      text,
    });
    res.status(201).json(note);
  })
);

router.delete(
  "/:notebookId/notes/:noteId",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;
    if (!isId(req.params.noteId)) {
      return res.status(404).json({ message: "Note not found." });
    }
    const result = await Note.deleteOne({
      _id: req.params.noteId,
      notebookId: notebook._id,
      userId: req.userId,
    });
    if (!result.deletedCount) {
      return res.status(404).json({ message: "Note not found." });
    }
    res.json({ ok: true });
  })
);

// ==========================================
// RAG TUTOR CHAT
//   retrieve (BM25) -> grounded Gemini answer -> citations
// ==========================================

router.post(
  "/:notebookId/chat",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const message = String(req.body?.message || "").trim();
    if (!message) return res.status(400).json({ message: "message is required." });
    if (message.length > 1000) {
      return res.status(400).json({ message: "Question is too long." });
    }

    const history = Array.isArray(req.body?.history)
      ? req.body.history
          .slice(-6)
          .map((m) => ({
            sender: m.sender === "user" ? "user" : "ai",
            text: String(m.text || "").slice(0, 1500),
          }))
      : [];

    // scope: this notebook (default) or every notebook in the project
    let pages;
    if (req.body?.scope === "project") {
      const siblings = await Notebook.find({
        projectId: notebook.projectId,
        userId: req.userId,
      }).lean();
      const titles = new Map(siblings.map((n) => [String(n._id), n.title]));
      const all = await PageSummary.find({
        notebookId: { $in: siblings.map((n) => n._id) },
      }).lean();
      pages = all.map((p) => ({
        ...p,
        notebookTitle: titles.get(String(p.notebookId)),
      }));
    } else {
      pages = await PageSummary.find({ notebookId: notebook._id }).lean();
    }

    const contexts = retrieve(buildRetrievalQuery(message, history), pages, {
      k: 4,
    });

    const sources = contexts.map((p) => ({
      pageNumber: p.pageNumber,
      title: p.title,
      notebookId: p.notebookId,
      notebookTitle: p.notebookTitle,
    }));

    // Nothing relevant: say so instead of letting a model improvise.
    if (contexts.length === 0) {
      return res.json({
        mode: "no-match",
        answer:
          "I couldn't find that in your notes. Try rephrasing with a term from the material, or check the Page Summaries tab.",
        sources: [],
      });
    }

    try {
      const { answer } = await answerFromContextAI({
        question: message,
        contexts,
        history,
      });
      return res.json({ mode: "ai", answer, sources });
    } catch (error) {
      console.error("[Tutor] AI failed, using extractive answer:", error.message);
      const top = contexts[0];
      const points = (top.summaryPoints || []).slice(0, 4);
      return res.json({
        mode: "extractive",
        answer:
          `From "${top.title}" [Page ${top.pageNumber}]:\n` +
          [top.keyConcept, ...points].filter(Boolean).map((l) => `• ${l}`).join("\n"),
        sources,
      });
    }
  })
);

// ==========================================
// MODE 2 — EXAM MODE (the night before)
// ==========================================

// Plan + mastery + cached cram pack in one call.
router.get(
  "/:notebookId/exam",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const { mastery } = await masteryFor(notebook._id, req.userId);
    const plan = buildExamPlan(mastery.topics, Number(req.query.hours) || 3);

    const focus = pickFocusTopics(mastery.topics, 6).map((t) => t.pageNumber);
    const pack = await ExamPack.findOne({
      notebookId: notebook._id,
      userId: req.userId,
    }).lean();

    const stale = pack
      ? [...focus].sort().join(",") !== [...pack.focusPages].sort().join(",")
      : false;

    res.json({ mastery, plan, pack: pack || null, packStale: stale });
  })
);

// Build (or rebuild) the cram sheet for the weakest topics.
router.post(
  "/:notebookId/exam/pack",
  authMiddleware,
  asyncRoute(async (req, res) => {
    const notebook = await ownedNotebook(req, res);
    if (!notebook) return;

    const { pages, mastery } = await masteryFor(notebook._id, req.userId);
    const focus = pickFocusTopics(mastery.topics, 6);
    const focusNums = focus.map((t) => t.pageNumber);
    const focusPages = pages.filter((p) => focusNums.includes(p.pageNumber));

    if (!focusPages.length) {
      // everything is strong: cram the least-secure few anyway
      const weakest = [...mastery.topics]
        .sort((a, b) => a.accuracy - b.accuracy)
        .slice(0, 3)
        .map((t) => t.pageNumber);
      focusPages.push(...pages.filter((p) => weakest.includes(p.pageNumber)));
    }
    if (!focusPages.length) {
      return res.status(400).json({ message: "This notebook has no pages yet." });
    }

    // order the pack weakest-first
    const order = new Map(focusNums.map((n, i) => [n, i]));
    focusPages.sort(
      (a, b) => (order.get(a.pageNumber) ?? 99) - (order.get(b.pageNumber) ?? 99)
    );

    let topics;
    let source = "ai";
    try {
      topics = await generateExamPackAI({
        focusPages,
        sourceName: notebook.sourceName,
      });
      if (!topics.length) throw new Error("empty pack");
    } catch (error) {
      console.error("[Exam Pack] AI failed, using summaries:", error.message);
      topics = buildSummaryExamPack(focusPages);
      source = "summary";
    }

    const pack = await ExamPack.findOneAndUpdate(
      { notebookId: notebook._id, userId: req.userId },
      {
        notebookId: notebook._id,
        userId: req.userId,
        focusPages: focusPages.map((p) => p.pageNumber),
        source,
        topics,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    res.status(201).json({ pack });
  })
);

export default router;
