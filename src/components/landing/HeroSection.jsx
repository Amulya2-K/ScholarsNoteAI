import { ArrowRight, Sparkles, Play } from "lucide-react";

function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-glow hero-glow-one"></div>
      <div className="hero-glow hero-glow-two"></div>

      <div className="hero-container">
        <div className="hero-content">

          <div className="hero-badge">
            <Sparkles size={15} />
            <span>AI-powered academic learning</span>
          </div>

          <h1>
            Turn your study material into
            <span className="hero-highlight"> an intelligent learning experience.</span>
          </h1>

          <p className="hero-description">
            Upload your notes, textbooks and presentations. ScholarsNote
            understands your material, tests your knowledge and helps you
            prepare smarter for your exam.
          </p>

          <div className="hero-actions">
            <button className="hero-primary-btn">
              Start Learning
              <ArrowRight size={18} />
            </button>

            <button className="hero-secondary-btn">
              <span className="play-icon">
                <Play size={13} fill="currentColor" />
              </span>
              See how it works
            </button>
          </div>

          <div className="hero-trust">
            <div className="trust-dots">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>

            <p>
              Built for focused exam preparation
            </p>
          </div>
        </div>

        <div className="hero-visual">

          <div className="floating-card card-top">
            <div className="floating-icon purple">
              ✦
            </div>
            <div>
              <strong>AI understands</strong>
              <span>Your study material</span>
            </div>
          </div>

          <div className="study-card">

            <div className="study-card-header">
              <div className="document-icon">
                📄
              </div>

              <div>
                <strong>Operating Systems</strong>
                <span>Chapter 04 · Process Management</span>
              </div>

              <div className="status-dot"></div>
            </div>

            <div className="study-divider"></div>

            <div className="study-progress">
              <div className="progress-label">
                <span>Understanding</span>
                <strong>78%</strong>
              </div>

              <div className="progress-bar">
                <div className="progress-fill"></div>
              </div>
            </div>

            <div className="topic-list">

              <div className="topic-row">
                <span className="topic-check">✓</span>
                <span>Process States</span>
                <span className="topic-score">92%</span>
              </div>

              <div className="topic-row">
                <span className="topic-check">✓</span>
                <span>Process Scheduling</span>
                <span className="topic-score">81%</span>
              </div>

              <div className="topic-row weak">
                <span className="topic-warning">!</span>
                <span>Context Switching</span>
                <span className="topic-score">54%</span>
              </div>

            </div>

            <div className="voice-preview">
              <div className="voice-info">
                <div className="voice-avatar">S</div>

                <div>
                  <strong>Exam Revision</strong>
                  <span>Indian English · 04:32</span>
                </div>
              </div>

              <button className="voice-play">
                <Play size={14} fill="currentColor" />
              </button>
            </div>

          </div>

          <div className="floating-card card-bottom">
            <div className="mini-wave">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>

            <div>
              <strong>Voice Revision</strong>
              <span>Ready to listen</span>
            </div>
          </div>

        </div>
      </div>

      <div className="hero-bottom-fade"></div>
    </section>
  );
}

export default HeroSection;