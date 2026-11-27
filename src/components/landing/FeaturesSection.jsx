import {
  FileText,
  MessageCircle,
  BarChart3,
  Highlighter,
  Zap,
  ArrowUpRight,
} from "lucide-react";

function FeaturesSection() {
  return (
    <section className="features-section" id="features">
      <div className="features-container">

        <div className="section-heading features-heading">
          <span className="section-eyebrow">BUILT FOR STUDYING</span>

          <h2>
            Everything you need to
            <span> learn smarter.</span>
          </h2>

          <p>
            ScholarsNote works with your study material from the first page
            until your final revision.
          </p>
        </div>

        <div className="features-grid">

          {/* Page-wise learning */}
          <div className="feature-card feature-large">
            <div className="feature-card-top">
              <div className="feature-icon">
                <FileText size={21} />
              </div>

              <span className="feature-label">SOURCE UNDERSTANDING</span>
            </div>

            <h3>Understand every page.</h3>

            <p>
              Instead of compressing an entire textbook into one tiny summary,
              ScholarsNote keeps the important details of each page or slide.
            </p>

            <div className="page-preview">
              <div className="preview-sidebar">
                <span className="active-page">01</span>
                <span>02</span>
                <span>03</span>
                <span>04</span>
                <span>05</span>
              </div>

              <div className="preview-document">
                <div className="preview-title"></div>
                <div className="preview-line long"></div>
                <div className="preview-line"></div>
                <div className="preview-line"></div>

                <div className="preview-summary">
                  <span>AI SUMMARY</span>
                  <div></div>
                  <div></div>
                  <div></div>
                </div>
              </div>
            </div>
          </div>

          {/* AI Chat */}
          <div className="feature-card">
            <div className="feature-card-top">
              <div className="feature-icon">
                <MessageCircle size={21} />
              </div>

              <span className="feature-label">AI TUTOR</span>
            </div>

            <h3>Ask your material.</h3>

            <p>
              Ask questions about the chapter and get explanations grounded in
              your source.
            </p>

            <div className="chat-preview">
              <div className="chat-user">
                Why does context switching happen?
              </div>

              <div className="chat-ai">
                <span className="ai-dot">✦</span>
                It happens when the CPU switches from one process to another...
              </div>
            </div>
          </div>

          {/* Analysis */}
          <div className="feature-card">
            <div className="feature-card-top">
              <div className="feature-icon">
                <BarChart3 size={21} />
              </div>

              <span className="feature-label">UNDERSTANDING</span>
            </div>

            <h3>Know what you know.</h3>

            <p>
              Your quiz answers become a simple picture of which topics you
              understand and which need another look.
            </p>

            <div className="analysis-preview">
              <div className="analysis-row">
                <span>Process States</span>
                <div className="analysis-bar">
                  <div style={{ width: "91%" }}></div>
                </div>
                <strong>91%</strong>
              </div>

              <div className="analysis-row">
                <span>Scheduling</span>
                <div className="analysis-bar">
                  <div style={{ width: "76%" }}></div>
                </div>
                <strong>76%</strong>
              </div>

              <div className="analysis-row">
                <span>Context Switching</span>
                <div className="analysis-bar">
                  <div style={{ width: "52%" }}></div>
                </div>
                <strong>52%</strong>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="feature-card notes-card">
            <div className="feature-card-top">
              <div className="feature-icon">
                <Highlighter size={21} />
              </div>

              <span className="feature-label">YOUR NOTES</span>
            </div>

            <h3>Highlight. Write. Remember.</h3>

            <p>
              Keep your own notes and highlights alongside the source while
              studying.
            </p>

            <div className="notes-preview">
              <div className="note-line"></div>
              <div className="note-line highlight-line"></div>
              <div className="note-line"></div>

              <div className="note-tag">
                Important concept
              </div>
            </div>
          </div>

          {/* Exam mode */}
          <div className="feature-card exam-feature-card">
            <div className="exam-feature-content">
              <div className="feature-card-top">
                <div className="feature-icon exam-icon">
                  <Zap size={21} />
                </div>

                <span className="feature-label">EXAM MODE</span>
              </div>

              <h3>
                One day left?
                <br />
                Study smarter.
              </h3>

              <p>
                Switch to Exam Mode when time is limited. Get the important
                concepts, focused revision and fast assessment without
                unnecessary detail.
              </p>

              <button className="feature-link">
                Explore Exam Mode
                <ArrowUpRight size={16} />
              </button>
            </div>

            <div className="exam-mini-ui">
              <div className="exam-header">
                <span>EXAM MODE</span>
                <span>01:42:18</span>
              </div>

              <div className="exam-progress">
                <div></div>
              </div>

              <div className="exam-question">
                <span>QUESTION 07</span>

                <h4>
                  Which concept is most important to remember?
                </h4>

                <div className="exam-option selected">
                  <span>A</span>
                  Process scheduling
                  <b>✓</b>
                </div>

                <div className="exam-option">
                  <span>B</span>
                  Memory allocation
                </div>

                <div className="exam-option">
                  <span>C</span>
                  File management
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;