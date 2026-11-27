import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import JSZip from "jszip";

import { resolveCorrectIndex, normalizeQuestions, extractJson } from "../services/quizUtils.js";
import { computeMastery, pickFocusTopics } from "../services/mastery.js";
import { retrieve, buildRetrievalQuery } from "../services/retrieval.js";
import { buildExamPlan } from "../services/examPlan.js";
import { extractPptxPages } from "../utils/pdfExtractor.js";

const opts = ["Alpha", "Beta", "Gamma", "Delta"];

test("resolveCorrectIndex handles text, letter, number and junk", () => {
  assert.equal(resolveCorrectIndex("Gamma", opts), 2);
  assert.equal(resolveCorrectIndex("gamma", opts), 2);
  assert.equal(resolveCorrectIndex("B", opts), 1);
  assert.equal(resolveCorrectIndex("Option D", opts), 3);
  assert.equal(resolveCorrectIndex("1", opts), 1);
  assert.equal(resolveCorrectIndex(0, opts), 0);
  assert.equal(resolveCorrectIndex("nope", opts), -1);
  assert.equal(resolveCorrectIndex(9, opts), -1);
});

test("normalizeQuestions: numeric index survives shuffle, bad rows dropped", () => {
  const pages = [{ pageNumber: 1, title: "T1" }, { pageNumber: 2, title: "T2" }];
  const raw = [
    { question: "Q1", options: opts, correctAnswer: "Gamma", pageNumber: 2, difficulty: "hard" },
    { question: "Q1", options: opts, correctAnswer: "Gamma", pageNumber: 2 }, // dup
    { question: "Q2", options: ["a", "a", "b", "c"], correctAnswer: "a" },     // dup options
    { question: "Q3", options: opts, correctAnswer: "zzz" },                    // unresolvable
    { question: "Q4", options: opts, correctAnswer: "A", pageNumber: 99 },      // bad citation
  ];
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = normalizeQuestions(raw, pages, { rng });
  assert.equal(out.length, 2);
  assert.equal(out[0].options[out[0].correctAnswer], "Gamma");
  assert.equal(out[0].difficulty, "Hard");
  assert.equal(out[0].topic, "T2");
  assert.equal(out[1].pageNumber, null); // untrusted citation removed
  assert.equal(out[1].options[out[1].correctAnswer], "Alpha");
});

test("extractJson strips fences and prose", () => {
  assert.deepEqual(extractJson('```json\n[{"a":1}]\n```'), [{ a: 1 }]);
  assert.deepEqual(extractJson('Here: {"x":2} done'), { x: 2 });
  assert.throws(() => extractJson("no json"));
});

const pages = [1, 2, 3, 4].map((n) => ({ pageNumber: n, title: `Topic ${n}`, keyConcept: "" }));
const ans = (pageNumber, correct) => ({ pageNumber, correct });

test("mastery: weak/strong/unassessed classification and ordering", () => {
  const attempts = [{
    createdAt: "2026-01-01", score: 3, total: 6,
    answers: [ans(1, false), ans(1, false), ans(2, true), ans(2, true), ans(3, true), ans(3, false)],
  }];
  const { topics, overall } = computeMastery(pages, attempts);
  const by = Object.fromEntries(topics.map((t) => [t.pageNumber, t.status]));
  assert.deepEqual(by, { 1: "weak", 2: "strong", 3: "developing", 4: "unassessed" });
  assert.equal(topics[0].pageNumber, 1); // weakest first
  assert.equal(overall, Math.round((0 + 100 + 50) / 3));
  assert.deepEqual(pickFocusTopics(topics).map((t) => t.pageNumber), [1, 3, 4]);
});

test("mastery: recent improvement outweighs old failure", () => {
  const attempts = [
    { createdAt: "2026-01-01", score: 0, total: 2, answers: [ans(1, false), ans(1, false)] },
    { createdAt: "2026-01-02", score: 3, total: 3, answers: [ans(1, true), ans(1, true), ans(1, true)] },
  ];
  const t = computeMastery(pages, attempts).topics.find((x) => x.pageNumber === 1);
  assert.ok(t.accuracy >= 75 && t.status === "strong", JSON.stringify(t));
});

test("retrieval ranks the right page and ignores gibberish", () => {
  const docs = [
    { pageNumber: 1, title: "Process Scheduling", keyConcept: "CPU scheduling decides which process runs", summaryPoints: ["Round robin uses a time quantum"], originalContent: "" },
    { pageNumber: 2, title: "Memory Paging", keyConcept: "Paging splits memory into frames", summaryPoints: ["Page tables map pages to frames"], originalContent: "" },
    { pageNumber: 3, title: "File Systems", keyConcept: "Files are stored in directories", summaryPoints: [], originalContent: "" },
  ];
  assert.equal(retrieve("how does round robin scheduling work?", docs)[0].pageNumber, 1);
  assert.equal(retrieve("what is a page table", docs)[0].pageNumber, 2);
  assert.deepEqual(retrieve("zxqv wibble", docs), []);
  const q = buildRetrievalQuery("and its advantages?", [{ sender: "user", text: "explain paging in memory" }]);
  assert.equal(retrieve(q, docs)[0].pageNumber, 2);
});

test("exam plan: weak topics get most time; short budgets drop strong topics", () => {
  const topics = [
    { pageNumber: 1, title: "A", status: "weak" },
    { pageNumber: 2, title: "B", status: "developing" },
    { pageNumber: 3, title: "C", status: "strong" },
  ];
  const plan = buildExamPlan(topics, 3);
  const rev = plan.blocks.filter((b) => b.type === "revise");
  assert.ok(rev[0].minutes > rev[2].minutes);
  assert.ok(Math.abs(plan.totalMinutes - 180) <= 6, `total ${plan.totalMinutes}`);
  const tight = buildExamPlan(topics, 0.5);
  assert.ok(tight.skippedTopics.length > 0);
  assert.equal(tight.skippedTopics.some((t) => t.title === "A"), false);
});

test("pptx extraction groups slides in pairs and decodes entities", async () => {
  const zip = new JSZip();
  const slide = (t) => `<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`;
  zip.file("ppt/slides/slide1.xml", slide("Intro &amp; goals"));
  zip.file("ppt/slides/slide2.xml", slide("Second"));
  zip.file("ppt/slides/slide10.xml", slide("Tenth"));
  zip.file("ppt/slides/slide3.xml", slide("Third"));
  const f = path.join(os.tmpdir(), `t-${Date.now()}.pptx`);
  fs.writeFileSync(f, await zip.generateAsync({ type: "nodebuffer" }));
  const pg = await extractPptxPages(f);
  fs.unlinkSync(f);
  assert.equal(pg.length, 2);
  assert.match(pg[0].text, /Intro & goals/);
  assert.match(pg[1].text, /Third[\s\S]*Tenth/); // numeric, not lexical, slide order
  await assert.rejects(extractPptxPages(f.replace(".pptx", "-missing.pptx")));
});
