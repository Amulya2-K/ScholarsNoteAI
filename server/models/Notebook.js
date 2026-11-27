import mongoose from "mongoose";

const notebookSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    unit: {
      type: String,
      default: "Unit 01",
    },
    sourceName: {
      type: String,
      default: "Material.pdf",
    },
    sourceType: {
      type: String,
      enum: ["pdf", "ppt"],
      default: "pdf",
    },
    totalPages: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Notebook", notebookSchema);
