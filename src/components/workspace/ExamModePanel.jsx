import { useEffect, useMemo, useState } from "react";
import { Zap, ListChecks, FileText, Brain, Headphones, Clock, RefreshCw, AlertTriangle, Lightbulb } from "lucide-react";
import { fetchExam, buildExamPack } from "../../services/api";
import QuizPanel from "./QuizPanel";
import VoicePlayer from "./VoicePlayer";

const SECTIONS = [
  { id: "plan", label: "Tonight's Plan", icon: ListChecks },
  { id: "cram", label: "Cram Sheet", icon: FileText },
  { id: "quiz", label: "Rapid Quiz", icon: Brain },
  { id: "voice", label: "Voice Revision", icon: Headphones },
];

const HOURS = [1, 2, 3, 5, 8];

const BLOCK_TARGET = { revise: "cram", triage: "plan", quiz: "quiz", voice: "voice", sprint: "cram" };
const BLOCK_ACTION = { revise: "Open cram sheet", quiz: "Start quiz", voice: "Listen", sprint: "Open cram sheet" };

const STATUS_COLOR = { weak: "#dc2626", developing: "#eab308", strong: "#16a34a", unassessed: "#9ca3af" };

export default function ExamModePanel({ notebook, pages, mastery, setMastery, quizzes, setQuizzes, onReviewPage }) {
  const [section, setSection] = useState("plan");
  const [hours, setHours] = useState(3);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState("");

  const attempts = mastery.trend.length;

  useEffect(() => {
    let cancelled = false;
    fetchExam(notebook.id, hours)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError("");
        }
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [notebook.id, hours, attempts]);

  const build = async () => {
    setBuilding(true);
    setError("");
    try {
      const { pack } = await buildExamPack(notebook.id);
      setData((prev) => ({ ...prev, pack, packStale: false }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBuilding(false);
    }
  };

  const pack = data?.pack;

  // What the voice reads: the cram sheet if built, else the weakest summaries.
  const voiceSegments = useMemo(() => {
    if (pack?.topics?.length) {
      return pack.topics.map((t) => ({
        label: t.title,
        text: [
          `${t.title}.`,
          t.mustKnow.length ? `Key points. ${t.mustKnow.join(". ")}.` : "",
          t.definitions.length ? `Definitions. ${t.definitions.join(". ")}.` : "",
          t.mnemonic ? `Memory hook. ${t.mnemonic}.` : "",
          t.commonMistakes.length ? `Avoid this mistake. ${t.commonMistakes[0]}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
      }));
    }
    const byNum = new Map(pages.map((p) => [p.pageNumber, p]));
    return mastery.topics
      .slice(0, 6)
      .map((t) => byNum.get(t.pageNumber))
      .filter(Boolean)
      .map((p) => ({
        label: p.title,
        text: `${p.title}. ${p.keyConcept} ${(p.summaryPoints || []).join(". ")}`,
      }));
  }, [pack, pages, mastery.topics]);

  if (loading) return <div className="sn-empty"><p>Preparing your exam plan…</p></div>;

  const plan = data?.plan;
  const weakCount = mastery.topics.filter((t) => t.status === "weak").length;
  const unknownCount = mastery.topics.filter((t) => t.status === "unassessed").length;

  return (
    <div className="exam-mode-workspace">
      <div className="exam-banner">
        <Zap size={22} color="#eab308" />
        <div>
          <h3>Exam Mode: {notebook.title}</h3>
          <p>
            {attempts === 0
              ? "You haven't been assessed yet — the rapid quiz will find your weak spots first."
              : `${weakCount} weak topic${weakCount === 1 ? "" : "s"}${
                  unknownCount ? `, ${unknownCount} untested` : ""
                }. Readiness ${mastery.overall ?? "—"}%.`}
          </p>
        </div>
        <label className="sn-hours">
          <Clock size={14} /> Time left
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h} hour{h === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="sn-subtabs">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button key={id} className={section === id ? "active" : ""} onClick={() => setSection(id)}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {error && <p className="sn-error">{error}</p>}

      {section === "plan" && plan && (
        <div className="sn-plan">
          <p className="sn-muted">
            {plan.totalMinutes} minutes, weakest topics first. Strong topics get a quick skim only.
          </p>
          <ol className="sn-plan-list">
            {plan.blocks.map((b, i) => (
              <li key={i} className={`sn-plan-block ${b.type}`}>
                <span className="sn-plan-min">{b.minutes}m</span>
                <div>
                  <strong>{b.title}</strong>
                  {b.status && (
                    <span className="sn-status-dot" style={{ background: STATUS_COLOR[b.status] }} title={b.status} />
                  )}
                  <p>{b.tip}</p>
                </div>
                {BLOCK_ACTION[b.type] && (
                  <button className="sn-link-btn" onClick={() => setSection(BLOCK_TARGET[b.type])}>
                    {BLOCK_ACTION[b.type]}
                  </button>
                )}
              </li>
            ))}
          </ol>
          {plan.skippedTopics.length > 0 && (
            <div className="sn-focus-note">
              <AlertTriangle size={14} /> Not enough time for: {plan.skippedTopics.map((t) => t.title).join(", ")}.
              Add more hours to cover them.
            </div>
          )}
        </div>
      )}

      {section === "cram" && (
        <div className="sn-cram">
          {!pack ? (
            <div className="sn-empty">
              <FileText size={28} color="#7566bd" />
              <h3>Build your cram sheet</h3>
              <p>One page per weak topic: must-know facts, definitions, memory hooks and likely exam questions.</p>
              <button className="submit-quiz-btn" onClick={build} disabled={building}>
                {building ? "Building…" : "Build cram sheet"}
              </button>
            </div>
          ) : (
            <>
              <div className="sn-cram-bar">
                <span className="sn-muted">
                  {pack.source === "summary"
                    ? "AI was unavailable, so this is built from your page summaries."
                    : "Built from your weakest topics."}
                </span>
                <button className="reset-quiz-btn" onClick={build} disabled={building}>
                  <RefreshCw size={13} /> {building ? "Rebuilding…" : "Rebuild"}
                </button>
              </div>
              {data.packStale && (
                <div className="sn-focus-note">
                  Your weak topics changed since this was built. Rebuild to focus on what's weak now.
                </div>
              )}
              {pack.topics.map((t) => (
                <article key={t.pageNumber} className="sn-cram-card">
                  <header>
                    <h4>{t.title}</h4>
                    <button className="sn-link-btn" onClick={() => onReviewPage(t.pageNumber)}>
                      Full notes
                    </button>
                  </header>
                  {t.mustKnow.length > 0 && (
                    <>
                      <h5>Must know</h5>
                      <ul>{t.mustKnow.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    </>
                  )}
                  {t.definitions.length > 0 && (
                    <>
                      <h5>Definitions</h5>
                      <ul>{t.definitions.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    </>
                  )}
                  {t.mnemonic && (
                    <p className="sn-mnemonic">
                      <Lightbulb size={14} /> {t.mnemonic}
                    </p>
                  )}
                  {t.commonMistakes.length > 0 && (
                    <>
                      <h5>Common mistakes</h5>
                      <ul>{t.commonMistakes.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    </>
                  )}
                  {t.likelyQuestions.length > 0 && (
                    <>
                      <h5>Likely questions</h5>
                      {t.likelyQuestions.map((q, i) => (
                        <details key={i} className="sn-qa">
                          <summary>{q.question}</summary>
                          <p>{q.answer}</p>
                        </details>
                      ))}
                    </>
                  )}
                </article>
              ))}
            </>
          )}
        </div>
      )}

      {section === "quiz" && (
        <QuizPanel
          notebook={notebook}
          quizzes={quizzes}
          setQuizzes={setQuizzes}
          mastery={mastery}
          setMastery={setMastery}
          mode="exam"
        />
      )}

      {section === "voice" && (
        <VoicePlayer
          title={pack ? "Your cram sheet, read aloud" : "Weak topics, read aloud"}
          subtitle={
            pack
              ? `${voiceSegments.length} topics from your cram sheet.`
              : "Build the cram sheet for a tighter script. Until then this reads your weakest page summaries."
          }
          segments={voiceSegments}
        />
      )}
    </div>
  );
}
