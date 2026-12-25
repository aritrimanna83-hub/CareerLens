
require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const cors = require("cors");

const connectDB = require("./db");
const authRoutes = require("./authRoutes");
const resumeRoutes = require("./resumeRoutes");
const interviewRoutes = require("./interviewRoutes");
const practiceRoutes = require("./practiceRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const aiRoutes = require("./aiRoutes");

const app = express();

// =====================================
// SECURITY MIDDLEWARE
// =====================================

app.use(express.json());
app.use(helmet());

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// =====================================
// LOGIN RATE LIMITER
// =====================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    }
});

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.send("CareerLens Backend is running!");
});

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/practice", practiceRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Gemini AI route
app.use("/api/ai", aiRoutes);

// =====================================
// SERVER CONFIGURATION
// =====================================

const PORT = process.env.PORT || 5000;

// =====================================
// START SERVER
// =====================================

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log("MongoDB connected successfully!");
            console.log(`Server running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
