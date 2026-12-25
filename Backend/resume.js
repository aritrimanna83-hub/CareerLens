
const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        title: {
            type: String,
            default: "My Resume"
        },

        source: {
            type: String,
            enum: ["file", "text"],
            required: true
        },

        originalName: {
            type: String
        },

        filePath: {
            type: String
        },

        fileType: {
            type: String
        },

        fileSize: {
            type: Number
        },

        resumeText: {
            type: String
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Resume", resumeSchema);
