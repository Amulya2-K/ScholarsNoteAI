import {
  FileText,
  Brain,
  ClipboardCheck,
  BarChart3,
  Headphones,
  ArrowDown,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: FileText,
    title: "Bring your material",
    description:
      "Upload a chapter from your textbook, PDF notes, or presentation and let ScholarsNote understand the source.",
  },
  {
    number: "02",
    icon: Brain,
    title: "Understand the topic",
    description:
      "Get page-wise summaries and an easy-to-follow explanation without losing the important concepts.",
  },
  {
    number: "03",
    icon: ClipboardCheck,
    title: "Test your understanding",
    description:
      "Take a short MCQ assessment with easy, medium, and hard questions based on the material.",
  },
  {
    number: "04",
    icon: BarChart3,
    title: "See what you know",
    description:
      "ScholarsNote analyses your answers and highlights the topics where you need more attention.",
  },
  {
    number: "05",
    icon: Headphones,
    title: "Revise with your AI voice tutor",
    description:
      "Listen to an intelligent voice revision of the chapter and finish with a focused final revision.",
  },
];

function WorkflowSection() {
  return (
    <section className="workflow-section" id="how-it-works">
      <div className="workflow-container">

        <div className="section-heading">
          <span className="section-eyebrow">
            HOW IT WORKS
          </span>

          <h2>
            From your notes to
            <span> exam-ready.</span>
          </h2>

          <p>
            ScholarsNote turns your study material into a guided learning
            experience designed for students who need to understand and revise
            quickly.
          </p>
        </div>

        <div className="workflow-list">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div className="workflow-step" key={step.number}>

                <div className="workflow-number">
                  {step.number}
                </div>

                <div className="workflow-icon">
                  <Icon size={22} strokeWidth={1.8} />
                </div>

                <div className="workflow-content">
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>

                {index !== steps.length - 1 && (
                  <div className="workflow-connector">
                    <ArrowDown size={15} />
                  </div>
                )}

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}

export default WorkflowSection;
