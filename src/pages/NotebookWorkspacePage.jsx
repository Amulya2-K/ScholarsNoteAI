import { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  MessageCircle,
  Brain,
  BarChart3,
  Highlighter,
  Headphones,
  Zap,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { fetchNotebookDetails } from "../services/api";
import QuizPanel from "../components/workspace/QuizPanel";
import AnalysisPanel from "../components/workspace/AnalysisPanel";
import ChatPanel from "../components/workspace/ChatPanel";
import NotesPanel from "../components/workspace/NotesPanel";
import VoicePlayer from "../components/workspace/VoicePlayer";
import ExamModePanel from "../components/workspace/ExamModePanel";

const LEARN_TABS = [
  { id: "pages", label: "Page-Wise Summaries", icon: BookOpen },
  { id: "chat", label: "AI Tutor Chat", icon: MessageCircle },
  { id: "quiz", label: "MCQ Assessment", icon: Brain },
  { id: "analysis", label: "Understanding Analysis", icon: BarChart3 },
  { id: "notes", label: "Notes & Highlights", icon: Highlighter },
  { id: "voice", label: "Voice Study", icon: Headphones },
];

const EMPTY_MASTERY = { topics: [], overall: null, trend: [] };

function NotebookWorkspacePage({ notebook, project, onBackToProject }) {
  const [mode, setMode] = useState("learn"); // "learn" | "exam"
  const [activeTab, setActiveTab] = useState("pages");
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pages, setPages] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [mastery, setMastery] = useState(EMPTY_MASTERY);
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchNotebookDetails(notebook.id);
        if (cancelled) return;
        setPages(data.pages || []);
        setQuizzes(data.quizzes || []);
        setMastery(data.mastery || EMPTY_MASTERY);
        setNotes(data.notes || []);
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load this notebook.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [notebook.id]);

  const currentPage = pages[currentPageIndex] || pages[0];

  // jump to a page by its page number (from analysis, chat citations, cram sheet)
  const openPage = (pageNumber) => {
    const idx = pages.findIndex((p) => p.pageNumber === pageNumber);
    if (idx !== -1) setCurrentPageIndex(idx);
    setMode("learn");
    setActiveTab("pages");
  };

  const weakTopics = useMemo(
    () => mastery.topics.filter((t) => t.status === "weak" || t.status === "developing"),
    [mastery]
  );

  const voiceSegments = useMemo(
    () =>
      pages.map((p) => ({
        label: p.title,
        text: `${p.title}. ${p.keyConcept || ""} ${(p.summaryPoints || []).join(". ")}`,
      })),
    [pages]
  );

  const header = (
    <header className="workspace-header">
      <div className="workspace-header-left">
        <button className="landing-return-btn" onClick={onBackToProject}>
          <ArrowLeft size={16} />
          <span>{project?.name || "Project"}</span>
        </button>

        <div className="workspace-title-box">
          <span className="unit-badge">{notebook.unit}</span>
          <h2>{notebook.title}</h2>
        </div>
      </div>

      <div className="workspace-header-right">
        <div className="sn-mode-switch" role="tablist" aria-label="Study mode">
          <button
            role="tab"
            aria-selected={mode === "learn"}
            className={mode === "learn" ? "active" : ""}
            onClick={() => setMode("learn")}
          >
            <GraduationCap size={15} /> Learn
          </button>
          <button
            role="tab"
            aria-selected={mode === "exam"}
            className={`exam ${mode === "exam" ? "active" : ""}`}
            onClick={() => setMode("exam")}
          >
            <Zap size={15} /> Exam Mode
          </button>
        </div>
        <div className="source-info-chip">
          <FileText size={14} />
          <span>{notebook.sourceName}</span>
        </div>
      </div>
    </header>
  );

  if (loading || error || pages.length === 0) {
    return (
      <div className="notebook-workspace-container">
        {header}
        <main className="workspace-body">
          <div className="sn-empty">
            {loading && <p>Loading your notebook…</p>}
            {!loading && error && (
              <>
                <h3>Couldn't open this notebook</h3>
                <p className="sn-error">{error}</p>
                <button className="submit-quiz-btn" onClick={onBackToProject}>
                  Back to project
                </button>
              </>
            )}
            {!loading && !error && (
              <>
                <h3>This notebook has no study material yet</h3>
                <p>Go back and upload a PDF or PPTX so ScholarsNote can summarise it and build your assessment.</p>
                <button className="submit-quiz-btn" onClick={onBackToProject}>
                  Back to project
                </button>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="notebook-workspace-container">
      {header}

      {mode === "learn" && (
        <nav className="workspace-nav-tabs">
          {LEARN_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-tab-btn ${activeTab === id ? "active" : ""}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      )}

      <main className="workspace-body">
        {mode === "exam" && (
          <ExamModePanel
            notebook={notebook}
            pages={pages}
            mastery={mastery}
            setMastery={setMastery}
            quizzes={quizzes}
            setQuizzes={setQuizzes}
            onReviewPage={openPage}
          />
        )}

        {mode === "learn" && activeTab === "pages" && (
          <div className="page-summary-view">
            <div className="page-navigator">
              <div className="page-nav-controls">
                <button disabled={currentPageIndex === 0} onClick={() => setCurrentPageIndex(currentPageIndex - 1)}>
                  <ChevronLeft size={18} /> Previous Page
                </button>

                <span className="page-indicator">
                  Page <strong>{currentPageIndex + 1}</strong> of {pages.length}
                </span>

                <button
                  disabled={currentPageIndex === pages.length - 1}
                  onClick={() => setCurrentPageIndex(currentPageIndex + 1)}
                >
                  Next Page <ChevronRight size={18} />
                </button>
              </div>

              <div className="page-numbers-bar">
                {pages.map((p, idx) => (
                  <button
                    key={p._id || idx}
                    className={`page-num-btn ${currentPageIndex === idx ? "active" : ""}`}
                    onClick={() => setCurrentPageIndex(idx)}
                  >
                    Page {p.pageNumber || idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="page-split-container">
              <div className="source-column-card">
                <div className="column-header">
                  <FileText size={16} color="#7566bd" />
                  <h3>Source Material (Page {currentPage?.pageNumber})</h3>
                </div>
                <h4>{currentPage?.title}</h4>
                <p className="source-body-text">{currentPage?.originalContent}</p>
              </div>

              <div className="summary-column-card">
                <div className="column-header">
                  <Sparkles size={16} color="#7566bd" />
                  <h3>AI Page Breakdown (No Details Lost)</h3>
                </div>

                <div className="key-concept-box">
                  <strong>Core Concept:</strong>
                  <p>{currentPage?.keyConcept}</p>
                </div>

                <ul className="summary-bullet-list">
                  {currentPage?.summaryPoints?.map((point, idx) => (
                    <li key={idx}>
                      <span className="bullet-dot">•</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {mode === "learn" && activeTab === "chat" && (
          <ChatPanel notebook={notebook} weakTopics={weakTopics} onOpenPage={openPage} />
        )}

        {mode === "learn" && activeTab === "quiz" && (
          <QuizPanel
            notebook={notebook}
            quizzes={quizzes}
            setQuizzes={setQuizzes}
            mastery={mastery}
            setMastery={setMastery}
            mode="learn"
            onGoAnalysis={() => setActiveTab("analysis")}
          />
        )}

        {mode === "learn" && activeTab === "analysis" && (
          <AnalysisPanel
            notebook={notebook}
            mastery={mastery}
            onReviewPage={openPage}
            onPractice={() => setActiveTab("quiz")}
          />
        )}

        {mode === "learn" && activeTab === "notes" && (
          <NotesPanel notebookId={notebook.id} notes={notes} setNotes={setNotes} />
        )}

        {mode === "learn" && activeTab === "voice" && (
          <div className="voice-workspace">
            <VoicePlayer
              title={`Listen to: ${notebook.title}`}
              subtitle="Reads each page's key concept and summary points aloud."
              segments={voiceSegments}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default NotebookWorkspacePage;
