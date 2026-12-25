
const mongoose = require("mongoose");

const practiceSessionSchema = new mongoose.Schema(
    {
        // =====================================
        // USER INFORMATION
        // =====================================

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Resume used for personalised AI interview
        resumeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Resume",
            default: null
        },

        // =====================================
        // INTERVIEW INFORMATION
        // =====================================

        interviewMode: {
            type: String,
            enum: ["Static", "CV-Based"],
            default: "Static"
        },

        category: {
            type: String,
            required: true,
            trim: true
        },

        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard"],
            default: "Easy"
        },

        // =====================================
        // QUESTIONS AND ANSWERS
        // =====================================

        questions: [
            {
                // Required for static questions.
                // Null for dynamically generated AI questions.
                questionId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "InterviewQuestion",
                    default: null
                },

                // Actual question text
                questionText: {
                    type: String,
                    default: ""
                },

                // Topic associated with the question
                topic: {
                    type: String,
                    default: ""
                },

                // Question classification
                questionType: {
                    type: String,
                    enum: ["Technical", "Project", "HR", "General"],
                    default: "Technical"
                },

                // Expected answer used internally for evaluation
                referenceAnswer: {
                    type: String,
                    default: ""
                },

                // Candidate's submitted answer
                userAnswer: {
                    type: String,
                    default: ""
                },

                // =====================================
                // AI EVALUATION
                // =====================================

                score: {
                    type: Number,
                    min: 0,
                    max: 10,
                    default: 0
                },

                feedback: {
                    type: String,
                    default: ""
                },

                aiEvaluation: {
                    accuracy: {
                        type: Number,
                        min: 0,
                        max: 10,
                        default: 0
                    },

                    relevance: {
                        type: Number,
                        min: 0,
                        max: 10,
                        default: 0
                    },

                    clarity: {
                        type: Number,
                        min: 0,
                        max: 10,
                        default: 0
                    },

                    completeness: {
                        type: Number,
                        min: 0,
                        max: 10,
                        default: 0
                    },

                    strengths: {
                        type: [String],
                        default: []
                    },

                    weaknesses: {
                        type: [String],
                        default: []
                    },

                    improvedAnswer: {
                        type: String,
                        default: ""
                    },

                    recommendations: {
                        type: [String],
                        default: []
                    }
                }
            }
        ],

        // =====================================
        // PERFORMANCE INFORMATION
        // =====================================

        totalScore: {
            type: Number,
            default: 0,
            min: 0
        },

        status: {
            type: String,
            enum: ["In Progress", "Completed"],
            default: "In Progress"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "PracticeSession",
    practiceSessionSchema
);
