import { useState, useEffect } from "react";
import {
  BookOpen,
  ArrowLeft,
  Plus,
  FileText,
  Clock,
  Headphones,
  Brain,
  Layers,
  ChevronRight,
  Upload,
  Loader2,
} from "lucide-react";
import { fetchNotebooks, createNotebook, uploadAndProcessDocument } from "../services/api";

function ProjectDetailPage({ project, onBack, onOpenNotebook }) {
  const [notebooks, setNotebooks] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newUnit, setNewUnit] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [sourceType, setSourceType] = useState("pdf");
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState("");
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    async function loadNotebooks() {
      if (project?.id) {
        try {
          const data = await fetchNotebooks(project.id);
          if (data && Array.isArray(data)) {
            const formatted = data.map((nb) => ({
              id: nb._id || nb.id,
              title: nb.title,
              unit: nb.unit,
              sourceName: nb.sourceName,
              sourceType: nb.sourceType,
              totalPages: nb.totalPages,
              pagesSummarized: nb.totalPages,
              quizCompleted: nb.attempts > 0,
              score: nb.latestScore != null ? `${nb.latestScore}%` : null,
              attempts: nb.attempts || 0,
              updatedAt: nb.updatedAt
                ? new Date(nb.updatedAt).toLocaleDateString()
                : "Recently",
            }));
            setNotebooks(formatted);
          } else {
            setNotebooks([]);
          }
        } catch (err) {
          console.log("Notebooks load notice:", err.message);
          setNotebooks([]);
        }
      }
    }
    loadNotebooks();
  }, [project]);

  
const handleCreateNotebook = async (e) => {
  e.preventDefault();

  if (!newTitle.trim()) return;

  if (!project?.id) {
    setUploadError("No project selected. Please reopen the project.");
    return;
  }

  setIsProcessingAI(true);
  setUploadError("");
  setAiStatusMsg("Uploading study document...");

  let succeeded = false;

  try {
    let savedNotebook;

    if (selectedFile) {
      const formData = new FormData();

      formData.append("file", selectedFile);
      formData.append("projectId", project.id);
      formData.append("title", newTitle.trim());
      formData.append("unit", newUnit || "Unit 01");
      formData.append("sourceType", sourceType);

      setAiStatusMsg(
        "Extracting document and generating summaries..."
      );

      const result = await uploadAndProcessDocument(formData);

      if (!result?.notebook?._id) {
        throw new Error(
          result?.message ||
            "The server did not return a saved notebook."
        );
      }

      savedNotebook = result.notebook;
    } else {
      const created = await createNotebook(
        project.id,
        newTitle.trim(),
        newUnit || "Unit 01",
        "Uploaded_Study_Material.pdf",
        sourceType
      );

      if (!created?._id) {
        throw new Error("Notebook was not saved by the server.");
      }

      savedNotebook = created;
    }

    const newNb = {
      id: savedNotebook._id,
      title: savedNotebook.title,
      unit: savedNotebook.unit,
      sourceName: savedNotebook.sourceName,
      sourceType: savedNotebook.sourceType,
      totalPages: savedNotebook.totalPages,
      pagesSummarized: savedNotebook.totalPages,
      quizCompleted: false,
      score: null,
      attempts: 0,
      updatedAt: "Just now",
    };

    setNotebooks((previous) => [newNb, ...previous]);
    succeeded = true;
  } catch (err) {
    console.error("Notebook creation failed:", err);
    setUploadError(
      err.message || "Upload failed. Please try again."
    );
  } finally {
    setIsProcessingAI(false);
    setAiStatusMsg("");

    // Clear the form only after successful creation.
    if (succeeded) {
      setNewTitle("");
      setNewUnit("");
      setSelectedFile(null);
      setShowCreateModal(false);
    }
  }
};


  return (
    <div className="project-detail-container">
      {/* Top Header */}
      <header className="dashboard-header">
        <div className="dash-header-left">
          <button className="landing-return-btn" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </button>

          <span className="dash-badge">PROJECT WORKSPACE</span>
        </div>

        <div className="dash-header-center">
          <div className="project-title-badge">
            <Layers size={16} color="#7566bd" />
            <strong>{project?.name || "Study Project"}</strong>
          </div>
        </div>

        <div className="dash-header-right">
          <button className="create-proj-btn" onClick={() => {
  setUploadError("");
  setShowCreateModal(true);
}}>
            <Plus size={16} />
            <span>New Notebook</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="dashboard-content">
        {/* Project Details Banner */}
        <div className="project-hero-card">
          <div className="project-hero-info">
            <span className="project-eyebrow">COURSE NOTEBOOKS & SOURCES</span>
            <h2>{project?.name || "Study Project"}</h2>
            <p>{project?.description || "Upload your textbook PDFs or lecture PPTs to generate page-wise summaries, quizzes, and voice audio."}</p>

            <div className="project-hero-tags">
              <span>Created: Recently</span>
              <span>•</span>
              <span>Last Modified: {project?.updatedAt || "Just now"}</span>
              <span>•</span>
              <span>{notebooks.length} Notebooks</span>
            </div>
          </div>

          <button className="create-notebook-hero-btn" onClick={() => setShowCreateModal(true)}>
            <Upload size={18} />
            <span>Add Source & Create Notebook</span>
          </button>
        </div>

        {/* Notebooks List Header */}
        <div className="projects-section-header">
          <div>
            <h3>Notebooks in this Project</h3>
            <p>Each notebook contains page-wise summaries, quizzes, notes, and Indian English AI audio.</p>
          </div>
        </div>

        {/* Notebooks Grid or Empty State */}
        {notebooks.length > 0 ? (
          <div className="notebooks-grid">
            {notebooks.map((nb) => (
              <div className="notebook-card" key={nb.id} onClick={() => onOpenNotebook(nb)}>
                <div className="notebook-card-top">
                  <span className="unit-pill">{nb.unit}</span>
                  <span className="source-tag">
                    <FileText size={13} />
                    {nb.sourceName}
                  </span>
                </div>

                <h4>{nb.title}</h4>

                <div className="notebook-features-summary">
                  <div className="feature-stat">
                    <BookOpen size={14} className="stat-icn purple" />
                    <span>
                      {nb.totalPages === 0
                        ? "No summaries yet"
                        : nb.sourceType === "pdf"
                        ? `${nb.totalPages} Page-wise Summaries`
                        : `${nb.totalPages} Slide-pair Summaries`}
                    </span>
                  </div>

                  <div className="feature-stat">
                    <Brain size={14} className="stat-icn blue" />
                    <span>{nb.quizCompleted
                        ? `Latest score: ${nb.score} · ${nb.attempts} attempt${nb.attempts === 1 ? "" : "s"}`
                        : "Assessment not taken yet"}</span>
                  </div>

                  <div className="feature-stat">
                    <Headphones size={14} className="stat-icn orange" />
                    <span>Voice revision &amp; Exam Mode ready</span>
                  </div>
                </div>

                <div className="notebook-card-footer">
                  <span className="nb-updated">
                    <Clock size={12} /> Updated {nb.updatedAt}
                  </span>

                  <button className="open-nb-btn" onClick={() => onOpenNotebook(nb)}>
                    Open Notebook
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state-card">
            <div className="empty-icon-circle">
              <BookOpen size={36} color="#7566bd" />
            </div>
            <h3>No Notebooks in this Project Yet</h3>
            <p>
              Upload a textbook PDF or presentation PPT to generate page-wise AI summaries, MCQ quizzes, and voice audio.
            </p>
            <button className="create-notebook-hero-btn" onClick={() => setShowCreateModal(true)}>
              <Upload size={18} />
              <span>Add Source & Create Notebook</span>
            </button>
          </div>
        )}
      </div>

      {/* Create New Notebook Modal */}
      {showCreateModal && (
        <div className="auth-overlay" onClick={() => !isProcessingAI && setShowCreateModal(false)}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
            <div className="auth-header">
              <div className="brand-icon">
                <BookOpen size={22} />
              </div>
              <h2>Create New Notebook</h2>
              <p>Add study material to <strong>{project?.name}</strong>.</p>
            </div>
            {uploadError && (
  <p
    role="alert"
    style={{
      color: "#b42318",
      background: "#fef3f2",
      padding: "10px",
      borderRadius: "8px",
      fontSize: "13px",
      margin: "12px 0",
    }}
  >
    {uploadError}
  </p>
)}

            {isProcessingAI ? (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <Loader2 size={36} className="ai-spinner" style={{ color: "#7566bd", animation: "spin 1s linear infinite", marginBottom: "14px" }} />
                <h3 style={{ fontSize: "16px", color: "#1b163d", marginBottom: "6px" }}>Gemini AI Processing Active</h3>
                <p style={{ fontSize: "13.5px", color: "#7566bd" }}>{aiStatusMsg}</p>
              </div>
            ) : (
              <form className="auth-form" onSubmit={handleCreateNotebook}>
                <div className="auth-input-group">
                  <label>Notebook Title</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="e.g. Unit 01: Core Concepts"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="auth-input-group">
                  <label>Unit / Chapter Label</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="e.g. Unit 01"
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                    />
                  </div>
                </div>

                <div className="auth-input-group">
                  <label>Source Document (PDF or PPT)</label>
                  <div className="input-wrapper" style={{ border: "1px dashed #7566bd", borderRadius: "12px", padding: "10px", background: "#f8f7fd" }}>
                    <input
                      type="file"
                      accept=".pdf,.pptx"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setSelectedFile(file);
                          setSourceType(file.name.toLowerCase().endsWith(".pptx") ? "ppt" : "pdf");
                        }
                      }}
                      style={{ padding: "4px" }}
                    />
                  </div>
                </div>

                <div className="auth-input-group">
                  <label>Summarization Mode</label>
                  <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
                    <button
                      type="button"
                      className={`auth-tab ${sourceType === "pdf" ? "active" : ""}`}
                      onClick={() => setSourceType("pdf")}
                      style={{ flex: 1 }}
                    >
                      📄 PDF (Page-by-Page)
                    </button>
                    <button
                      type="button"
                      className={`auth-tab ${sourceType === "ppt" ? "active" : ""}`}
                      onClick={() => setSourceType("ppt")}
                      style={{ flex: 1 }}
                    >
                      📊 PPT (2 Slides at a Time)
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
                  <button
                    type="button"
                    className="login-btn"
                    style={{ flex: 1, border: "1px solid #e2dfef", padding: "12px" }}
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="auth-submit-btn" style={{ flex: 1, marginTop: 0 }}>
                    Upload & Process AI
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectDetailPage;

