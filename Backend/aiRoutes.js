const express = require("express");
const router = express.Router();

const authMiddleware = require("./authMiddleware");
const { testGemini } = require("./aiController");

// Protected Gemini connection test
router.post("/test", authMiddleware, testGemini);

module.exports = router;