import { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  FolderPlus,
  Search,
  LogOut,
  Sparkles,
  Headphones,
  FileText,
  Clock,
  ArrowRight,
  Home,
  CheckCircle2,
} from "lucide-react";
import { fetchProjects, createProject } from "../services/api";

function DashboardPage({ user, onLogout, onReturnToLanding, onSelectProject }) {
  const [projects, setProjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    async function loadProjects() {
      try {
        const data = await fetchProjects();
        if (data && Array.isArray(data)) {
          const formatted = data.map((p) => ({
            id: p._id || p.id,
            name: p.name,
            description: p.description,
            notebooksCount: p.notebooksCount || 0,
            sourcesCount: p.sourcesCount || 0,
            updatedAt: "Recently",
            color: p.color || "#7566bd",
          }));
          setProjects(formatted);
        } else {
          setProjects([]);
        }
      } catch (err) {
        console.log("Projects load notice:", err.message);
        setProjects([]);
      }
    }
    loadProjects();
  }, [user]);

  const handleCreateProjectSubmit = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreateError("");
    try {
      const created = await createProject(newProjectName, newProjectDesc, "#7566bd");
      const newProjItem = {
        id: created._id ,
        name: created.name,
        description: created.description,
        notebooksCount: 0,
        sourcesCount: 0,
        updatedAt: "Just now",
        color: created.color || "#7566bd",
      };
      setProjects([newProjItem, ...projects]);
    } catch (err) {
      // Don't invent a local-only project: it has no server id, so every
      // notebook created inside it would fail.
      setCreateError(err.message || "Could not create the project.");
      return;
    }

    setNewProjectName("");
    setNewProjectDesc("");
    setShowCreateModal(false);
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="dashboard-container">
      {/* Top Header Navigation */}
      <header className="dashboard-header">
        <div className="dash-header-left">
          <div className="brand" onClick={onReturnToLanding} style={{ cursor: "pointer" }}>
            <div className="brand-icon">
              <BookOpen size={20} strokeWidth={2.2} />
            </div>
            <span>ScholarsNote</span>
          </div>

          <span className="dash-badge">STUDENT DASHBOARD</span>
        </div>

        <div className="dash-header-center">
          <div className="dash-search-wrapper">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search your projects or topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="dash-header-right">
          <button className="landing-return-btn" onClick={onReturnToLanding} title="View Landing Page">
            <Home size={16} />
            <span>Landing Page</span>
          </button>

          <div className="dash-user-info">
            <div className="avatar-circle">{user?.name ? user.name[0].toUpperCase() : "S"}</div>
            <div className="user-text">
              <strong>{user?.name || "Student"}</strong>
              <span>{user?.email || "student@scholarsnote.ai"}</span>
            </div>
          </div>

          <button className="logout-icon-btn" onClick={onLogout} title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="dashboard-content">
        {/* Welcome & Overview Banner */}
        <div className="dash-hero-banner">
          <div>
            <h2>Welcome, {user?.name || "Student"}! 👋</h2>
            <p>
              Your personal academic workspace is ready. Create a project to upload study material, generate page-wise summaries, MCQ quizzes, and Indian English AI voice audio.
            </p>
          </div>

          <button className="create-proj-btn" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} />
            <span>New Project</span>
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="dash-stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">
              <FolderPlus size={20} />
            </div>
            <div>
              <h3>{projects.length}</h3>
              <span>Your Projects</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">
              <FileText size={20} />
            </div>
            <div>
              <h3>{projects.reduce((acc, p) => acc + (p.notebooksCount || 0), 0)}</h3>
              <span>Study Notebooks</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h3>100%</h3>
              <span>Page Summary Detail</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">
              <Headphones size={20} />
            </div>
            <div>
              <h3>Ready</h3>
              <span>Indian English Voice</span>
            </div>
          </div>
        </div>

        {/* Projects Section */}
        <div className="projects-section-header">
          <div>
            <h3>Your Study Projects</h3>
            <p>Projects group your course material, textbooks, and AI quizzes together.</p>
          </div>

          {projects.length > 0 && (
            <button className="create-proj-secondary-btn" onClick={() => setShowCreateModal(true)}>
              <Plus size={16} />
              <span>Create Project</span>
            </button>
          )}
        </div>

        {/* Projects Grid or Empty State */}
        {filteredProjects.length > 0 ? (
          <div className="projects-grid">
            {filteredProjects.map((project) => (
              <div className="project-card" key={project.id} onClick={() => onSelectProject && onSelectProject(project)}>
                <div className="project-card-top">
                  <div className="project-folder-icon" style={{ background: `${project.color}15`, color: project.color }}>
                    <FolderPlus size={22} />
                  </div>
                  <span className="project-time">
                    <Clock size={13} /> {project.updatedAt}
                  </span>
                </div>

                <h4>{project.name}</h4>
                <p>{project.description}</p>

                <div className="project-meta">
                  <div className="meta-pill">
                    <BookOpen size={14} />
                    <span>{project.notebooksCount} Notebooks</span>
                  </div>
                  <div className="meta-pill">
                    <FileText size={14} />
                    <span>{project.sourcesCount} Sources</span>
                  </div>
                </div>

                <div className="project-card-footer">
                  <span className="voice-enabled-tag">
                    <Sparkles size={13} /> Voice Study Ready
                  </span>
                  <button className="open-proj-btn" onClick={(e) => { e.stopPropagation(); onSelectProject && onSelectProject(project); }}>
                    Open Project
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state-card">
            <div className="empty-icon-circle">
              <FolderPlus size={36} color="#7566bd" />
            </div>
            <h3>No Projects Created Yet</h3>
            <p>
              Your workspace is empty. Click below to create your first study project and upload your textbook PDFs or lecture PPTs.
            </p>
            <button className="create-proj-btn" onClick={() => setShowCreateModal(true)}>
              <Plus size={18} />
              <span>Create Your First Project</span>
            </button>
          </div>
        )}
      </div>

      {/* Create New Project Modal */}
      {showCreateModal && (
        <div className="auth-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
            <div className="auth-header">
              <div className="brand-icon">
                <FolderPlus size={22} />
              </div>
              <h2>Create New Project</h2>
              <p>Organize your subject material and study notebooks.</p>
            </div>

            <form className="auth-form" onSubmit={handleCreateProjectSubmit}>
              <div className="auth-input-group">
                <label>Project Name</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    placeholder="e.g. Operating Systems, Physics Unit 1, Data Structures"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-input-group">
                <label>Description (Optional)</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    placeholder="Course details, chapter list, or notes"
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                  />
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
                {createError && <p className="sn-error" style={{ flexBasis: "100%" }}>{createError}</p>}
                <button type="submit" className="auth-submit-btn" style={{ flex: 1, marginTop: 0 }}>
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
