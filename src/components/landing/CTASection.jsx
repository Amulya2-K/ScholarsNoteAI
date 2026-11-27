import { ArrowRight, Sparkles, BookOpen, Headphones, Zap } from "lucide-react";

function CTASection() {
  return (
    <section className="cta-section">
      <div className="cta-container">
        <div className="cta-card">
          <div className="cta-glow cta-glow-1"></div>
          <div className="cta-glow cta-glow-2"></div>

          <div className="cta-content">
            <div className="cta-badge">
              <Sparkles size={14} />
              READY FOR YOUR NEXT EXAM?
            </div>

            <h2>
              Transform your study material into an
              <br />
              <span>intelligent learning assistant today.</span>
            </h2>

            <p>
              Join students using ScholarsNote for page-wise summaries, Indian English AI voice revision, and fast Exam Mode preparation.
            </p>

            <div className="cta-highlights">
              <div className="cta-highlight-item">
                <BookOpen size={16} />
                <span>Page-by-page PDF summaries</span>
              </div>
              <div className="cta-highlight-item">
                <Headphones size={16} />
                <span>Indian English AI audio</span>
              </div>
              <div className="cta-highlight-item">
                <Zap size={16} />
                <span>1-Day Exam Mode</span>
              </div>
            </div>

            <div className="cta-actions">
              <button className="cta-primary-btn">
                Get Started Free
                <ArrowRight size={18} />
              </button>

              <span className="cta-subtext">No credit card required · Free to try</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CTASection;
