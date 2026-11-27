import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    selected: { type: Number, default: null }, // null = skipped
    correct: { type: Boolean, required: true },
    pageNumber: { type: Number, default: null },
    topic: { type: String, default: "" },
    difficulty: { type: String, default: "Medium" },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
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
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },
    kind: { type: String, default: "baseline" },
    round: { type: Number, default: 1 },
    score: { type: Number, required: true }, // number correct
    total: { type: Number, required: true },
    answers: [answerSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Attempt", attemptSchema);
