
const express = require("express");
const router = express.Router();

const authMiddleware = require("./authMiddleware");
const upload = require("./uploadMiddleware");

const {
    uploadResume,
    createTextResume,
    getMyResumes,
    deleteResume,
    analyzeResume,
    matchJobDescription
} = require("./resumeController");

// Get all resumes of logged-in user
router.get("/my-resumes", authMiddleware, getMyResumes);

// Match resume with job description
router.post(
    "/:id/match-job",
    authMiddleware,
    matchJobDescription
);
// Analyze a particular resume
router.get("/:id/analyze", authMiddleware, analyzeResume);
// Delete a resume
router.delete("/:id", authMiddleware, deleteResume);


// Upload PDF, DOCX or TXT
router.post(
    "/upload",
    authMiddleware,
    upload.single("resume"),
    uploadResume
);

// Save resume text directly
router.post(
    "/text",
    authMiddleware,
    createTextResume
);

module.exports = router;
