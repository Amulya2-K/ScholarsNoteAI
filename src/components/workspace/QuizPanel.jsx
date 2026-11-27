import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle, Target, Loader2, Timer, Sparkles } from "lucide-react";
import { generateBaselineQuiz, generateAdaptiveQuiz, submitQuiz } from "../../services/api";

const KIND_LABEL = { baseline: "Baseline", adaptive: "Targeted", exam: "Rapid-fire" };

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * One component for both modes.
 *  - learn: baseline + targeted rounds, no timer
 *  - exam:  rapid-fire rounds on weak topics, with a timer
 */
export default function QuizPanel({
  notebook,
  quizzes,
  setQuizzes,
  mastery,
  setMastery,
  mode = "learn",
  onGoAnalysis,
}) {
  const isExam = mode === "exam";
  const visible = useMemo(
    () => quizzes.filter((q) => (isExam ? q.kind === "exam" : q.kind !== "exam")),
    [quizzes, isExam]
  );

  const [activeId, setActiveId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState({}); // quizId -> { attempt, review }
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [focusNote, setFocusNote] = useState(null);
  const [seconds, setSeconds] = useState(0);

  const active = visible.find((q) => q._id === activeId) || visible[visible.length - 1] || null;
  const result = active ? results[active._id] : null;
  const reviewById = useMemo(
    () => new Map((result?.review || []).map((r) => [r.questionId, r])),
    [result]
  );

  // exam timer: runs while a quiz is open and unsubmitted
  useEffect(() => {
    if (!isExam || !active || result) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isExam, active, result]);

  const needFocus = mastery.topics.filter((t) => t.status === "weak" || t.status === "developing");
  const weakOnly = mastery.topics.filter((t) => t.status === "weak");
  const answered = active ? active.questions.filter((q) => answers[q._id] !== undefined).length : 0;

  const run = async (label, fn) => {
    setBusy(label);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const openQuiz = (quiz) => {
    setQuizzes((prev) => (prev.some((q) => q._id === quiz._id) ? prev : [...prev, quiz]));
    setActiveId(quiz._id);
    setAnswers({});
    setSeconds(0);
  };

  const createBaseline = () =>
    run("baseline", async () => {
      openQuiz(await generateBaselineQuiz(notebook.id));
    });

  const createTargeted = () =>
    run("adaptive", async () => {
      const res = await generateAdaptiveQuiz(notebook.id, isExam ? "exam" : "adaptive", isExam ? 12 : 10);
      setFocusNote({ focus: res.focus, strongEverywhere: res.strongEverywhere });
      openQuiz(res.quiz);
    });

  const submit = () =>
    run("submit", async () => {
      const res = await submitQuiz(notebook.id, active._id, answers);
      setResults((prev) => ({ ...prev, [active._id]: res }));
      setMastery(res.mastery);
    });

  const retake = () => {
    setResults((prev) => {
      const copy = { ...prev };
      delete copy[active._id];
      return copy;
    });
    setAnswers({});
    setSeconds(0);
  };

  // ---------- empty state ----------
  if (!active) {
    return (
      <div className="quiz-workspace">
        <div className="sn-empty">
          <Target size={28} color="#7566bd" />
          {isExam ? (
            <>
              <h3>Rapid-fire quiz on your weak topics</h3>
              <p>
                {mastery.overall === null
                  ? "You haven't been assessed yet, so we'll quiz across all topics to find what to cram."
                  : `We'll aim 12 timed questions at your ${weakOnly.length || needFocus.length} weakest topics.`}
              </p>
              <button className="submit-quiz-btn" onClick={createTargeted} disabled={!!busy}>
                {busy ? "Generating…" : "Start rapid-fire quiz"}
              </button>
            </>
          ) : (
            <>
              <h3>Start with a baseline assessment</h3>
              <p>
                10 questions across all pages. Your answers show exactly which topics need work,
                and the next round is built around them.
              </p>
              <button className="submit-quiz-btn" onClick={createBaseline} disabled={!!busy}>
                {busy ? "Generating…" : "Generate baseline assessment"}
              </button>
            </>
          )}
          {error && <p className="sn-error">{error}</p>}
        </div>
      </div>
    );
  }

  // ---------- quiz ----------
  return (
    <div className="quiz-workspace">
      {visible.length > 1 && (
        <div className="sn-round-tabs">
          {visible.map((q, i) => (
            <button
              key={q._id}
              className={q._id === active._id ? "active" : ""}
              onClick={() => {
                setActiveId(q._id);
                setAnswers({});
                setSeconds(0);
              }}
            >
              {i + 1}. {KIND_LABEL[q.kind]}
            </button>
          ))}
        </div>
      )}

      <div className="quiz-header-banner">
        <div>
          <h3>
            {isExam ? "Rapid-fire round" : `Round ${active.round} · ${KIND_LABEL[active.kind]}`}
          </h3>
          <p>
            {active.focusTopics?.length
              ? `Focused on: ${active.focusTopics.join(" · ")}`
              : `Baseline across "${notebook.title}" — Easy 25%, Medium 50%, Hard 25%.`}
          </p>
        </div>
        <div className="sn-quiz-actions">
          {isExam && !result && (
            <span className="sn-timer">
              <Timer size={14} /> {fmtTime(seconds)}
            </span>
          )}
          {!result ? (
            <button
              className="submit-quiz-btn"
              onClick={submit}
              disabled={busy === "submit" || answered === 0}
              title={answered === 0 ? "Answer at least one question" : ""}
            >
              {busy === "submit" ? "Grading…" : `Submit (${answered}/${active.questions.length})`}
            </button>
          ) : (
            <button className="reset-quiz-btn" onClick={retake}>
              Retake
            </button>
          )}
        </div>
      </div>

      {error && <p className="sn-error">{error}</p>}

      {result && (
        <div className="sn-result-card">
          <div className="sn-score">
            <strong>{result.attempt.percent}%</strong>
            <span>
              {result.attempt.score} / {result.attempt.total} correct
              {isExam && ` · ${fmtTime(seconds)}`}
            </span>
          </div>

          <div className="sn-result-body">
            {weakOnly.length > 0 ? (
              <>
                <p>
                  <strong>Needs work:</strong> {weakOnly.map((t) => t.title).join(" · ")}
                </p>
                <button className="submit-quiz-btn" onClick={createTargeted} disabled={!!busy}>
                  {busy === "adaptive" ? (
                    <>
                      <Loader2 size={14} className="sn-spin" /> Building…
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} /> {isExam ? "Another rapid-fire round" : "Practice my weak topics"}
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <p>
                  {needFocus.length > 0
                    ? `Getting there — ${needFocus.length} topic(s) still developing.`
                    : "Strong across the board. Try a harder challenge round."}
                </p>
                <button className="submit-quiz-btn" onClick={createTargeted} disabled={!!busy}>
                  {busy === "adaptive" ? "Building…" : isExam ? "Another round" : "Next targeted round"}
                </button>
              </>
            )}
            {!isExam && (
              <button className="reset-quiz-btn" onClick={onGoAnalysis}>
                See full analysis
              </button>
            )}
          </div>
        </div>
      )}

      {!result && focusNote && active.kind !== "baseline" && (
        <div className="sn-focus-note">
          {focusNote.strongEverywhere
            ? "You're strong everywhere, so this is a challenge round on your least-secure topics."
            : `Built from your weak spots: ${focusNote.focus
                .map((f) => `${f.title} (${f.accuracy}%)`)
                .join(", ")}.`}
        </div>
      )}

      <div className="questions-list">
        {active.questions.map((q, qIndex) => {
          const selected = answers[q._id];
          const rev = reviewById.get(q._id);
          return (
            <div className="quiz-question-card" key={q._id}>
              <div className="q-card-top">
                <span className={`diff-tag ${(q.difficulty || "medium").toLowerCase()}`}>{q.difficulty}</span>
                {q.topic && <span className="sn-topic-chip">{q.topic}</span>}
                <span className="q-number">Question {qIndex + 1}</span>
              </div>

              <h4>{q.question}</h4>

              <div className="options-list">
                {q.options.map((optText, idx) => {
                  const isSelected = selected === idx;
                  const isCorrect = rev && rev.correctAnswer === idx;
                  let cls = "quiz-option";
                  if (rev) {
                    if (isCorrect) cls += " correct";
                    else if (isSelected) cls += " incorrect";
                  } else if (isSelected) {
                    cls += " selected";
                  }
                  return (
                    <div
                      key={idx}
                      role="button"
                      tabIndex={0}
                      className={cls}
                      onClick={() => !result && setAnswers((a) => ({ ...a, [q._id]: idx }))}
                      onKeyDown={(e) => {
                        if ((e.key === "Enter" || e.key === " ") && !result) {
                          e.preventDefault();
                          setAnswers((a) => ({ ...a, [q._id]: idx }));
                        }
                      }}
                    >
                      <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                      <span className="option-text">{optText}</span>
                      {rev && isCorrect && <CheckCircle2 size={16} className="status-icn green" />}
                      {rev && isSelected && !isCorrect && <XCircle size={16} className="status-icn red" />}
                    </div>
                  );
                })}
              </div>

              {rev && (
                <div className="concept-explanation-box">
                  <strong>
                    {rev.selected === null ? "Skipped" : rev.correct ? "Correct" : "Not quite"} — explanation:
                  </strong>
                  <p>{rev.explanation || "No explanation provided."}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
