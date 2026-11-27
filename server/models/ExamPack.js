import mongoose from "mongoose";

// Cached "night before" cram sheet for one user + notebook.
const examPackSchema = new mongoose.Schema(
  {
    notebookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notebook",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Which topics the pack was built for (pageNumbers), so we can tell
    // when it has gone stale after new quiz attempts.
    focusPages: [{ type: Number }],
    source: { type: String, enum: ["ai", "summary"], default: "ai" },
    topics: [
      {
        _id: false,
        pageNumber: Number,
        title: String,
        mustKnow: [String],
        definitions: [String],
        mnemonic: { type: String, default: "" },
        commonMistakes: [String],
        likelyQuestions: [
          { _id: false, question: String, answer: String },
        ],
      },
    ],
  },
  { timestamps: true }
);

examPackSchema.index({ notebookId: 1, userId: 1 }, { unique: true });

export default mongoose.model("ExamPack", examPackSchema);
