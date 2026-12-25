
const express = require("express");
const router = express.Router();

const authMiddleware = require("./authMiddleware");

const {
    getDashboardStats
} = require("./dashboardController");

// Get dashboard statistics
router.get("/stats", authMiddleware, getDashboardStats);

module.exports = router;
