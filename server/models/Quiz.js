import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: {
    type: [String],
    validate: (v) => Array.isArray(v) && v.length >= 2,
  },
  // Index (0-based) into `options`. The AI layer normalises whatever
  // Gemini returns (letter, text or index) into this number.
  correctAnswer: { type: Number, required: true, min: 0 },
  explanation: { type: String, default: "" },
  difficulty: {
    type: String,
    enum: ["Easy", "Medium", "Hard"],
    default: "Medium",
  },
  // Topic tracking: what the weak-area analysis groups by.
  topic: { type: String, default: "" },
  pageNumber: { type: Number, default: null },
});

const quizSchema = new mongoose.Schema(
  {
    notebookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notebook",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // baseline = first assessment, adaptive = targeted at weak topics,
    // exam = rapid-fire night-before round
    kind: {
      type: String,
      enum: ["baseline", "adaptive", "exam"],
      default: "baseline",
    },
    round: { type: Number, default: 1 },
    focusTopics: [{ type: String }],
    questions: [questionSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Quiz", quizSchema);
