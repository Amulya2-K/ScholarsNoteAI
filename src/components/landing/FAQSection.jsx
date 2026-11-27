import { useState } from "react";
import { HelpCircle, ChevronDown, Sparkles } from "lucide-react";

const faqs = [
  {
    question: "How is ScholarsNote different from generic AI summarizers or NotebookLM?",
    answer:
      "Unlike standard AI tools that compress an entire 50-page PDF into one short summary and lose key details, ScholarsNote generates page-wise summaries for PDFs and 2-slide pair summaries for PPTs. This ensures every critical formula, definition, and diagram explanation is preserved for your study needs.",
  },
  {
    question: "How does page-wise and slide-wise AI summarization work?",
    answer:
      "When you upload a textbook or lecture presentation, ScholarsNote breaks down the document page by page (or every 2 slides for PPTs). You can read each page's breakdown individually, test your knowledge per page, or generate topic-wide summaries without losing context.",
  },
  {
    question: "What is the Indian English AI Voice feature?",
    answer:
      "ScholarsNote converts your chapter summaries into voice study material narrated in a clear, natural Indian English accent. Audio is generated in manageable, topic-based sections (4-8 minutes each) rather than one massive file, so you can listen and revise on the go.",
  },
  {
    question: "What is Exam Mode and when should I use it?",
    answer:
      "Exam Mode is designed for high-stress, last-minute preparation (like the day before an exam). It filters out non-essential background details, highlights core exam concepts, prioritizes your weak areas, provides rapid MCQ assessments, and generates concise voice revision audio.",
  },
  {
    question: "How do quizzes and knowledge analysis work?",
    answer:
      "After reading or listening to a topic, you take an MCQ assessment (balanced with 25% easy, 50% medium, and 25% hard questions). If you answer incorrectly, ScholarsNote explains the underlying concept. Your scores feed directly into a Knowledge Analysis dashboard showing what you've mastered and what needs revision.",
  },
  {
    question: "How are my projects and notebooks organized?",
    answer:
      "ScholarsNote uses a simple hierarchy: Projects → Notebooks → Units → Chapters → Pages/Topics. You can create projects for each subject (e.g., Operating Systems, Data Structures) and add notebooks with source files, summaries, notes, quizzes, and voice audio.",
  },
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState(null);

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="faq-section" id="faq">
      <div className="faq-container">
        <div className="section-heading faq-heading">
          <div className="faq-badge">
            <HelpCircle size={15} />
            <span>GOT QUESTIONS?</span>
          </div>

          <h2>
            Frequently Asked <span>Questions</span>
          </h2>

          <p>
            Everything you need to know about ScholarsNote, page-wise summaries,
            Indian English AI voice, and Exam Mode.
          </p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`faq-item ${isOpen ? "open" : ""}`}
                onClick={() => toggleFAQ(index)}
              >
                <div className="faq-question">
                  <h3>{faq.question}</h3>
                  <div className="faq-icon">
                    <ChevronDown size={18} />
                  </div>
                </div>

                {isOpen && (
                  <div className="faq-answer">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="faq-footer-note">
          <Sparkles size={16} />
          <span>Have more questions? Our AI tutor is ready to help once you log in.</span>
        </div>
      </div>
    </section>
  );
}

export default FAQSection;
