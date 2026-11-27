import express from "express";
import Project from "../models/Project.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// ==========================================
// GET ALL PROJECTS FOR LOGGED-IN USER
// ==========================================

router.get("/", authMiddleware, async (req, res) => {
  try {
    const projects = await Project.find({
      userId: req.userId,
    }).sort({ updatedAt: -1 });

    res.json(projects);
  } catch (error) {
    console.error("Fetch projects error:", error);

    res.status(500).json({
      message: "Failed to fetch projects.",
    });
  }
});

// ==========================================
// CREATE PROJECT FOR LOGGED-IN USER
// ==========================================

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, description, color } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Project name is required.",
      });
    }

    const project = await Project.create({
      name: name.trim(),
      description:
        description?.trim() ||
        "Study project for course material.",
      color: color || "#7566bd",

      // IMPORTANT:
      // User ID comes from the verified JWT.
      userId: req.userId,
    });

    res.status(201).json(project);
  } catch (error) {
    console.error("Create project error:", error);

    res.status(500).json({
      message: "Failed to create project.",
    });
  }
});

export default router;