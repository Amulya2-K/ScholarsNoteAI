import { useState, useEffect } from "react";
import Navbar from "./components/landing/Navbar";
import HeroSection from "./components/landing/HeroSection";
import WorkflowSection from "./components/landing/WorkflowSection";
import FeaturesSection from "./components/landing/FeaturesSection";
import VoiceSection from "./components/landing/VoiceSection";
import ExamModeSection from "./components/landing/ExamModeSection";
import FAQSection from "./components/landing/FAQSection";
import CTASection from "./components/landing/CTASection";
import Footer from "./components/landing/Footer";
import AuthModal from "./components/auth/AuthModal";
import DashboardPage from "./pages/DashboardPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import NotebookWorkspacePage from "./pages/NotebookWorkspacePage";
import { fetchCurrentUser, logoutUser } from "./services/api";

function App() {
  const [currentView, setCurrentView] = useState("landing"); // "landing" | "dashboard" | "project" | "notebook"
  const [user, setUser] = useState(null); // null | { name, email }
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedNotebook, setSelectedNotebook] = useState(null);
  const [authModal, setAuthModal] = useState({ isOpen: false, tab: "login" });

  const [restoring, setRestoring] = useState(() => Boolean(localStorage.getItem("token")));

  // Keep the student signed in across refreshes (previously every refresh
  // dropped them back to the landing page).
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    let cancelled = false;
    fetchCurrentUser()
      .then(({ user: u }) => {
        if (cancelled) return;
        setUser(u);
        setCurrentView("dashboard");
      })
      .catch(() => logoutUser())
      .finally(() => !cancelled && setRestoring(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // Any API call that comes back 401 ends the session cleanly.
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setSelectedProject(null);
      setSelectedNotebook(null);
      setCurrentView("landing");
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  const handleOpenAuth = (tab = "login") => {
    setAuthModal({ isOpen: true, tab });
  };

  const handleCloseAuth = () => {
    setAuthModal({ isOpen: false, tab: "login" });
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setAuthModal({ isOpen: false, tab: "login" });
    setCurrentView("dashboard");
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setSelectedProject(null);
    setSelectedNotebook(null);
    setCurrentView("landing");
  };

  const handleSelectProject = (project) => {
    setSelectedProject(project);
    setCurrentView("project");
  };

  const handleOpenNotebook = (notebook) => {
    setSelectedNotebook(notebook);
    setCurrentView("notebook");
  };

  if (restoring) return null;

  // View: Notebook Workspace
  if (currentView === "notebook" && user && selectedNotebook) {
    return (
      <NotebookWorkspacePage
        notebook={selectedNotebook}
        project={selectedProject}
        onBackToProject={() => setCurrentView("project")}
      />
    );
  }

  // View: Project Detail
  if (currentView === "project" && user && selectedProject) {
    return (
      <ProjectDetailPage
        project={selectedProject}
        onBack={() => setCurrentView("dashboard")}
        onOpenNotebook={handleOpenNotebook}
      />
    );
  }

  // View: Dashboard
  if (currentView === "dashboard" && user) {
    return (
      <DashboardPage
        user={user}
        onLogout={handleLogout}
        onReturnToLanding={() => setCurrentView("landing")}
        onSelectProject={handleSelectProject}
      />
    );
  }

  // View: Public Landing Page
  return (
    <>
      <Navbar
        onOpenAuth={handleOpenAuth}
        user={user}
        onGoToDashboard={() => setCurrentView("dashboard")}
        onLogout={handleLogout}
      />

      <main>
        <HeroSection />
        <WorkflowSection />
        <FeaturesSection />
        <VoiceSection />
        <ExamModeSection />
        <FAQSection />
        <CTASection />
      </main>

      <Footer />

      <AuthModal
        isOpen={authModal.isOpen}
        initialTab={authModal.tab}
        onClose={handleCloseAuth}
        onLoginSuccess={handleLoginSuccess}
      />
    </>
  );
}

export default App;