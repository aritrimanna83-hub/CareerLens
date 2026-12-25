const express = require("express");
const router = express.Router();

const authMiddleware = require("./authMiddleware");

const {
    startPractice,
    submitAnswer,
    completePractice,
    getPracticeHistory,
    generateAIInterview
} = require("./practiceController");

router.post("/ai/generate", authMiddleware, generateAIInterview);

router.post("/start", authMiddleware, startPractice);

router.post("/:sessionId/answer/:questionId", authMiddleware, submitAnswer);

router.post("/:sessionId/complete", authMiddleware, completePractice);

router.get("/history", authMiddleware, getPracticeHistory);

module.exports = router;