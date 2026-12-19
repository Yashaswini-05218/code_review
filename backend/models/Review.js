const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema({
    title: String,
    category: String,
    severity: {
        type: String,
        enum: ["Critical", "High", "Medium", "Low"]
    },
    line: Number,
    description: String,
    rootCause: String,
    suggestion: String
}, { _id: false });

const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        code: {
            type: String,
            required: true
        },

        language: {
            type: String,
            required: true
        },

        summary: String,

        overallStatus: {
            type: String,
            enum: ["issues_found", "no_issues"]
        },

        issues: [issueSchema],

        correctedCode: String,

        explanation: String,

        bestPractices: [String],

        memory: {
            memoriesRetrieved: {
                type: Number,
                default: 0
            },
            memorySaved: {
                type: Boolean,
                default: false
            },
            memoryUsed: {
                type: Boolean,
                default: false
            }
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);