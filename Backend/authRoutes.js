
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getUserProfile
} = require("./authController");

const authMiddleware = require("./authMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected profile route
router.get("/profile", authMiddleware, getUserProfile);

module.exports = router;
