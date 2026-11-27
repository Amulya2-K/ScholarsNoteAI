
import { X, BookOpen, ArrowRight, User, Mail, Lock } from "lucide-react";
import { useState } from "react";

import { signupUser, loginUser } from "../../services/api";

function AuthModal({ isOpen, initialTab = "login", onClose, onLoginSuccess }) {
  const [tab, setTab] = useState(initialTab);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;
const handleSubmit = async (e) => {
  e.preventDefault();
  setErrorMsg("");
  setLoading(true);

  try {
    const res =
      tab === "signup"
        ? await signupUser(fullName, email, password)
        : await loginUser(email, password);

    // Save authentication information
    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));

    // Login succeeded
    onLoginSuccess(res.user);

  } catch (err) {
    console.error("Authentication error:", err);

    setErrorMsg(
      err.message || "Invalid email or password. Please try again."
    );
  } finally {
    setLoading(false);
  }
};
   

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="auth-close-btn" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        <div className="auth-header">
          <div className="brand-icon">
            <BookOpen size={22} strokeWidth={2.2} />
          </div>
          <h2>Welcome to ScholarsNote</h2>
          <p>Your intelligent AI study assistant</p>
        </div>

        {errorMsg && (
          <div style={{ color: "#dc2626", background: "#fef2f2", padding: "10px", borderRadius: "8px", fontSize: "13px", marginBottom: "14px", textAlign: "center" }}>
            {errorMsg}
          </div>
        )}

        {/* Tab Switcher */}
        <div className="auth-tabs">
          <button
            className={`auth-tab ${tab === "login" ? "active" : ""}`}
            onClick={() => setTab("login")}
          >
            Log In
          </button>
          <button
            className={`auth-tab ${tab === "signup" ? "active" : ""}`}
            onClick={() => setTab("signup")}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form className="auth-form" onSubmit={handleSubmit}>
          {tab === "signup" && (
            <div className="auth-input-group">
              <label>Full Name</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="auth-input-group">
            <label>Email Address</label>
            <div className="input-wrapper">
              <Mail size={18} className="input-icon" />
              <input
                type="email"
                placeholder="student@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Password</label>
            <div className="input-wrapper">
              <Lock size={18} className="input-icon" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? "Processing..." : tab === "login" ? "Log In" : "Create Account"}
            <ArrowRight size={18} />
          </button>
        </form>

        
      </div>
    </div>
  );
}

export default AuthModal;
