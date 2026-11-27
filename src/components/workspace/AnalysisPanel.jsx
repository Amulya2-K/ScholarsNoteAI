import { Target, BookOpen, TrendingUp } from "lucide-react";

const STATUS = {
  weak: { label: "Needs revision", color: "#dc2626" },
  developing: { label: "Getting there", color: "#eab308" },
  strong: { label: "Well understood", color: "#16a34a" },
  unassessed: { label: "Not tested yet", color: "#9ca3af" },
};

const KIND_LABEL = { baseline: "Baseline", adaptive: "Targeted", exam: "Rapid-fire" };

export default function AnalysisPanel({ notebook, mastery, onReviewPage, onPractice }) {
  const { topics, overall, trend } = mastery;
  const weak = topics.filter((t) => t.status === "weak");

  if (trend.length === 0) {
    return (
      <div className="analysis-workspace">
        <div className="sn-empty">
          <TrendingUp size={28} color="#7566bd" />
          <h3>No results yet</h3>
          <p>Take the baseline assessment and this page will show exactly which topics you're weak on.</p>
          <button className="submit-quiz-btn" onClick={onPractice}>
            Go to assessment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="analysis-workspace">
      <div className="analysis-summary-card">
        <div className="sn-analysis-head">
          <div>
            <h3>Knowledge & Topic Breakdown</h3>
            <p>
              Topic mastery for <strong>{notebook.title}</strong>, based on {trend.length} attempt
              {trend.length === 1 ? "" : "s"} (recent attempts count most).
            </p>
          </div>
          {overall !== null && (
            <div className="sn-overall">
              <strong>{overall}%</strong>
              <span>overall</span>
            </div>
          )}
        </div>

        <div className="analysis-topic-bars">
          {topics.map((t) => {
            const st = STATUS[t.status];
            return (
              <div className="topic-bar-row" key={t.pageNumber}>
                <div className="bar-label">
                  <strong>{t.title}</strong>
                  <span>
                    {st.label}
                    {t.attempted > 0 && ` · ${t.correct}/${t.attempted} answered right`}
                  </span>
                </div>
                <div className="progress-bar">
                  <div style={{ width: `${t.status === "unassessed" ? 0 : t.accuracy}%`, background: st.color }} />
                </div>
                <span className="score-num" style={{ color: st.color }}>
                  {t.status === "unassessed" ? "—" : `${t.accuracy}%`}
                </span>
                <button className="sn-link-btn" onClick={() => onReviewPage(t.pageNumber)}>
                  <BookOpen size={13} /> Review
                </button>
              </div>
            );
          })}
        </div>

        {weak.length > 0 && (
          <div className="sn-cta-row">
            <p>
              <strong>{weak.length}</strong> weak topic{weak.length === 1 ? "" : "s"} found. A targeted round
              will focus only on these.
            </p>
            <button className="submit-quiz-btn" onClick={onPractice}>
              <Target size={14} /> Practice weak topics
            </button>
          </div>
        )}
      </div>

      <div className="analysis-summary-card">
        <h3>Progress across rounds</h3>
        <div className="sn-trend">
          {trend.map((a) => (
            <div key={a.attempt} className="sn-trend-col" title={`${a.percent}%`}>
              <span className="sn-trend-val">{a.percent}%</span>
              <div className="sn-trend-bar">
                <div style={{ height: `${a.percent}%` }} />
              </div>
              <span className="sn-trend-label">
                {a.attempt}. {KIND_LABEL[a.kind] || a.kind}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
