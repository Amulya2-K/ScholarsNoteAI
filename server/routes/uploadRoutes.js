import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import Notebook from "../models/Notebook.js";
import Project from "../models/Project.js";
import PageSummary from "../models/PageSummary.js";
import Quiz from "../models/Quiz.js";

import authMiddleware from "../middleware/authMiddleware.js";

import { extractPdfPages, extractPptxPages } from "../utils/pdfExtractor.js";

import {
  createWordBasedChunks,
  summarizeChunkAI,
  fallbackPageSummary,
  generateLearningQuizAI,
} from "../services/aiService.js";

const router = express.Router();

// ==========================================
// MULTER STORAGE
// ==========================================

const UPLOAD_DIR = path.resolve("uploads");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const safe = path
      .basename(file.originalname)
      .replace(/[^\w.\-]+/g, "_");
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === ".pdf" || ext === ".pptx") return cb(null, true);
    if (ext === ".ppt") {
      return cb(
        new Error(
          "Legacy .ppt files are not supported. Open it in PowerPoint and Save As .pptx."
        )
      );
    }
    cb(new Error("Only PDF and PPTX files are supported."));
  },
});

// Turn multer errors (too big, wrong type) into clean 400s.
const uploadSingle = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large (max 25 MB)."
        : err.message || "Upload failed.";
    res.status(400).json({ message });
  });
};

// ==========================================
// PROCESS UPLOADED FILE
// ==========================================

router.post("/process", authMiddleware, uploadSingle, async (req, res) => {
  const file = req.file;
  let notebook = null;

  try {
    const { projectId, title, unit } = req.body;

    if (!file) {
      return res.status(400).json({
        message: "Please attach a PDF or PPTX file.",
      });
    }

    if (!projectId) {
      return res.status(400).json({ message: "Project ID is required." });
    }

    // ---- ownership ----
    const project = await Project.findOne({
      _id: projectId,
      userId: req.userId,
    });

    if (!project) {
      return res.status(404).json({
        message: "Project not found or access denied.",
      });
    }

    const sourceName = file.originalname;
    // Trust the real extension, not a client-supplied field.
    const type =
      path.extname(sourceName).toLowerCase() === ".pdf" ? "pdf" : "ppt";

    // ---- 1. extract ----
    const extractedPages =
      type === "pdf"
        ? await extractPdfPages(file.path)
        : await extractPptxPages(file.path);

    console.log(
      `[Upload] ${type.toUpperCase()} contains ${extractedPages.length} pages.`
    );

    // ---- 2. notebook ----
    notebook = await Notebook.create({
      projectId,
      userId: req.userId,
      title: (title || "").trim() || `Notebook: ${sourceName}`,
      unit: unit || "Unit 01",
      sourceName,
      sourceType: type,
      totalPages: 0,
    });

    // ---- 3. summarise (one Gemini call per ~6000-word chunk) ----
    const aiChunks = createWordBasedChunks(extractedPages, 6000);
    console.log(`[AI] ${aiChunks.length} chunks.`);

    const pageDocs = [];
    let degraded = false;

    for (const [index, chunk] of aiChunks.entries()) {
      console.log(
        `[AI Summary] chunk ${index + 1}/${aiChunks.length} ` +
          `(${chunk.totalWords} words, pages ${chunk.startPage}-${chunk.endPage})`
      );

      let summaries = [];
      try {
        summaries = await summarizeChunkAI(chunk, type, sourceName);
      } catch (error) {
        degraded = true;
        console.error(
          `[AI Summary] chunk ${index + 1} failed, using fallback: ${error.message}`
        );
      }

      // Any page the model skipped (or whose chunk failed) still gets
      // an entry, so the student never silently loses a page.
      const done = new Set(summaries.map((s) => s.pageNumber));
      for (const page of chunk.pages) {
        if (!done.has(page.pageNumber)) {
          degraded = true;
          summaries.push(fallbackPageSummary(page));
        }
      }

      for (const s of summaries) {
        pageDocs.push({ notebookId: notebook._id, ...s });
      }
    }

    // De-duplicate page numbers (model could repeat one) and sort.
    const unique = new Map();
    for (const d of pageDocs) {
      if (!unique.has(d.pageNumber) && d.originalContent) {
        unique.set(d.pageNumber, d);
      }
    }
    const finalDocs = [...unique.values()].sort(
      (a, b) => a.pageNumber - b.pageNumber
    );

    if (finalDocs.length === 0) {
      throw new Error("No readable content could be extracted.");
    }

    const savedPages = await PageSummary.insertMany(finalDocs);

    notebook.totalPages = savedPages.length;
    await notebook.save();

    // ---- 4. baseline quiz (failure here must not lose the notebook) ----
    let quizDoc = null;
    let quizError = null;
    try {
      const questions = await generateLearningQuizAI(
        finalDocs,
        sourceName
      );
      if (questions.length === 0) {
        throw new Error("The AI returned no usable questions.");
      }
      quizDoc = await Quiz.create({
        notebookId: notebook._id,
        userId: req.userId,
        kind: "baseline",
        round: 1,
        questions,
      });
    } catch (error) {
      quizError = error.message;
      console.error("[AI Quiz] baseline failed:", error.message);
    }

    res.status(201).json({
      message: degraded
        ? "Notebook created. Some pages could not be AI-summarised and show extracted text instead."
        : `Processed ${savedPages.length} pages for ${sourceName}.`,
      degraded,
      quizError,
      notebook,
      pageSummaries: savedPages,
      quiz: quizDoc ? quizDoc.questions : [],
    });
  } catch (error) {
    console.error("[Upload Error]:", error);

    // Don't leave an empty half-built notebook behind.
    if (notebook) {
      await PageSummary.deleteMany({ notebookId: notebook._id }).catch(() => {});
      await Notebook.deleteOne({ _id: notebook._id }).catch(() => {});
    }

    res.status(500).json({
      message: error.message || "Failed to process uploaded document.",
    });
  } finally {
    // The original upload isn't needed once its text is stored.
    if (file?.path) fs.unlink(file.path, () => {});
  }
});

export default router;
