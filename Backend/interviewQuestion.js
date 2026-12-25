
const mongoose = require("mongoose");

const interviewQuestionSchema = new mongoose.Schema(
    {
        category: {
            type: String,
            required: true,
            trim: true
        },

        topic: {
            type: String,
            required: true,
            trim: true
        },

        question: {
            type: String,
            required: true,
            trim: true
        },

        answer: {
            type: String,
            required: true,
            trim: true
        },

        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard"],
            default: "Easy"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "InterviewQuestion",
    interviewQuestionSchema
);
