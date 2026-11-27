import { BookOpen, Headphones, Heart } from "lucide-react";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-top">
          {/* Brand Info */}
          <div className="footer-brand">
            <a href="/" className="brand">
              <div className="brand-icon">
                <BookOpen size={20} strokeWidth={2.2} />
              </div>
              <span>ScholarsNote</span>
            </a>

            <p>
              An intelligent academic AI study assistant that turns your study material into structured learning, interactive quizzes, page-wise summaries, and Indian English voice revision.
            </p>

            <div className="footer-badge">
              <Headphones size={14} />
              <span>Powered by Indian English AI Voice</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="footer-column">
            <h4>Product</h4>
            <ul>
              <li><a href="#features">Features</a></li>
              <li><a href="#how-it-works">How It Works</a></li>
              <li><a href="#voice-study">Voice Revision</a></li>
              <li><a href="#exam-mode">Exam Mode</a></li>
              <li><a href="#faq">FAQ</a></li>
            </ul>
          </div>

          {/* Study Tools Column */}
          <div className="footer-column">
            <h4>Study Tools</h4>
            <ul>
              <li><a href="#features">Page-wise Summaries</a></li>
              <li><a href="#features">PPT Slide Summaries</a></li>
              <li><a href="#features">MCQ Assessments</a></li>
              <li><a href="#features">Understanding Analysis</a></li>
              <li><a href="#features">Personal Notes</a></li>
            </ul>
          </div>

          {/* Modes Column */}
          <div className="footer-column">
            <h4>Study Modes</h4>
            <ul>
              <li><a href="#features">Normal Learning Flow</a></li>
              <li><a href="#exam-mode">1-Day Exam Preparation</a></li>
              <li><a href="#voice-study">Audio Revision Mode</a></li>
              <li><a href="#features">Weak Topic Revision</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} ScholarsNote. All rights reserved.</p>

          <p className="footer-credit">
            Built with <Heart size={13} fill="#a78bfa" color="#a78bfa" /> for dedicated students
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
