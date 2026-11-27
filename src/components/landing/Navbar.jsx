import { useState, useEffect } from "react";
import { ArrowRight, BookOpen, Menu, X, UserCheck, LogOut, LayoutDashboard } from "lucide-react";

function Navbar({ onOpenAuth, user, onGoToDashboard, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleAction = (tab) => {
    setMobileMenuOpen(false);
    if (onOpenAuth) onOpenAuth(tab);
  };

  return (
    <nav className={`navbar ${scrolled ? "scrolled" : ""}`}>
      <div className="nav-container">
        <a href="/" className="brand">
          <div className="brand-icon">
            <BookOpen size={20} strokeWidth={2.2} />
          </div>
          <span>ScholarsNote</span>
        </a>

        <div className={`nav-links ${mobileMenuOpen ? "open" : ""}`}>
          <a href="#features" onClick={() => setMobileMenuOpen(false)}>
            Features
          </a>
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
            How it works
          </a>
          <a href="#voice-study" onClick={() => setMobileMenuOpen(false)}>
            Voice Study
          </a>
          <a href="#exam-mode" onClick={() => setMobileMenuOpen(false)}>
            Exam Mode
          </a>
          <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
            FAQ
          </a>

          <div className="mobile-actions">
            {user ? (
              <>
                <button className="signup-btn" onClick={onGoToDashboard}>
                  <LayoutDashboard size={16} />
                  Dashboard
                </button>
                <button className="login-btn" onClick={onLogout}>
                  <LogOut size={16} /> Log out
                </button>
              </>
            ) : (
              <>
                <button className="login-btn" onClick={() => handleAction("login")}>
                  Log in
                </button>
                <button className="signup-btn" onClick={() => handleAction("signup")}>
                  Get Started
                  <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="nav-actions desktop-actions">
          {user ? (
            <>
              <button className="user-profile-badge" onClick={onGoToDashboard} title="Go to Dashboard">
                <UserCheck size={16} />
                <span>{user.name}</span>
              </button>
              <button className="signup-btn" onClick={onGoToDashboard}>
                <LayoutDashboard size={16} />
                Dashboard
              </button>
              <button className="login-btn icon-only" onClick={onLogout} title="Log out">
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <button className="login-btn" onClick={() => handleAction("login")}>
                Log in
              </button>
              <button className="signup-btn" onClick={() => handleAction("signup")}>
                Get Started
                <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>

        <button
          className="mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;