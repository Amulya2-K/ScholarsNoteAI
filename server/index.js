import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import notebookRoutes from "./routes/notebookRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";



dotenv.config();

console.log("===== ENV TEST =====");
console.log(
  "GEMINI KEY:",
  process.env.GEMINI_API_KEY ? "YES" : "NO"
);
console.log("====================");
const app = express();

// ==============================
// Middleware
// ==============================

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ==============================
// Routes
// ==============================

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/notebooks", notebookRoutes);
app.use("/api/upload", uploadRoutes);

// ==============================
// Health Check
// ==============================

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "ScholarsNote Backend API is running smoothly!",
  });
});

// Last-resort error handler: always answer with JSON, never an HTML stack.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("[Unhandled]", err);
  res.status(err.status || 500).json({ message: err.message || "Server error." });
});

// ==============================
// Start Server
// ==============================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `[ScholarsNote Server] Running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();