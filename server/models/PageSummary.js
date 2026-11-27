import mongoose from "mongoose";

const pageSummarySchema = new mongoose.Schema(
  {
    notebookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notebook",
      required: true,
    },
    pageNumber: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      default: "",
    },
    originalContent: {
      type: String,
      required: true,
    },
    summaryPoints: [
      {
        type: String,
      },
    ],
    keyConcept: {
      type: String,
      default: "",
    }, 
  },
  { timestamps: true }
);

export default mongoose.model("PageSummary", pageSummarySchema);
