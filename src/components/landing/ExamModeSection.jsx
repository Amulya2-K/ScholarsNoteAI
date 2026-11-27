import {
  Clock3,
  Zap,
  CheckCircle2,
  Brain,
  Headphones,
  ArrowRight,
} from "lucide-react";

function ExamModeSection() {
  return (
    <section className="exam-mode-section" id="exam-mode">
      <div className="exam-mode-container">

        <div className="exam-mode-copy">
          <div className="exam-mode-badge">
            <Clock3 size={14} />
            WHEN THE EXAM IS TOMORROW
          </div>

          <h2>
            Less time.
            <br />
            <span>More revision.</span>
          </h2>

          <p>
            Exam Mode removes the unnecessary parts and focuses your
            remaining time on the concepts that matter most.
          </p>

          <div className="exam-mode-features">

            <div className="exam-mode-feature">
              <div>
                <Zap size={16} />
              </div>

              <span>
                Fast chapter revision
              </span>
            </div>

            <div className="exam-mode-feature">
              <div>
                <Brain size={16} />
              </div>

              <span>
                Important concepts and weak areas
              </span>
            </div>

            <div className="exam-mode-feature">
              <div>
                <Headphones size={16} />
              </div>

              <span>
                Voice-based final revision
              </span>
            </div>

          </div>

          <button className="exam-mode-button">
            Try Exam Mode
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="exam-dashboard">

          <div className="exam-dashboard-top">
            <div>
              <span>EXAM MODE</span>
              <h3>Operating Systems</h3>
            </div>

            <div className="time-left">
              <Clock3 size={14} />
              <span>3h 24m</span>
            </div>
          </div>

          <div className="exam-status">
            <div className="status-heading">
              <span>Revision progress</span>
              <strong>68%</strong>
            </div>

            <div className="status-bar">
              <div></div>
            </div>

            <p>
              You're covering the important topics first.
            </p>
          </div>

          <div className="exam-topics">

            <div className="topic-heading">
              <span>TOPICS TO REVISE</span>
              <span>STATUS</span>
            </div>

            <div className="topic-row">
              <div className="topic-info">
                <div className="topic-icon">
                  <CheckCircle2 size={14} />
                </div>

                <div>
                  <strong>Process Management</strong>
                  <span>Well understood</span>
                </div>
              </div>

              <span className="topic-done">
                Done
              </span>
            </div>

            <div className="topic-row">
              <div className="topic-info">
                <div className="topic-icon">
                  <Brain size={14} />
                </div>

                <div>
                  <strong>CPU Scheduling</strong>
                  <span>Needs revision</span>
                </div>
              </div>

              <span className="topic-focus">
                Focus
              </span>
            </div>

            <div className="topic-row">
              <div className="topic-info">
                <div className="topic-icon">
                  <Brain size={14} />
                </div>

                <div>
                  <strong>Deadlocks</strong>
                  <span>Important concept</span>
                </div>
              </div>

              <span className="topic-focus">
                Focus
              </span>
            </div>

          </div>

          <div className="exam-revision-card">

            <div className="revision-icon">
              <Headphones size={17} />
            </div>

            <div className="revision-content">
              <span>UP NEXT</span>
              <strong>Voice Revision</strong>
              <p>
                CPU Scheduling · 07:42
              </p>
            </div>

            <button>
              <ArrowRight size={15} />
            </button>

          </div>

        </div>

      </div>
    </section>
  );
}

export default ExamModeSection;