
const express = require("express");
const router = express.Router();

const authMiddleware = require("./authMiddleware");
const adminMiddleware = require("./adminMiddleware");

const {
    addQuestion,
    updateQuestion,
    deleteQuestion,
    getAllQuestions,
    getQuestionsByCategory,
    getQuestionsByDifficulty,
    getQuestionAnswer
} = require("./interviewController");

// Add a new interview question
router.post("/add", authMiddleware, adminMiddleware, addQuestion);

// Edit an interview question (Admin only)
router.put("/:id", authMiddleware, adminMiddleware, updateQuestion);

// Delete an interview question (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteQuestion);

// Get all interview questions
router.get("/", authMiddleware, getAllQuestions);

// Get questions by category
router.get("/category/:category", authMiddleware, getQuestionsByCategory);

// Get questions by difficulty
router.get("/difficulty/:difficulty", authMiddleware, getQuestionsByDifficulty);

// Get answer of a particular question
router.get("/:id/answer", authMiddleware, getQuestionAnswer);

module.exports = router;
