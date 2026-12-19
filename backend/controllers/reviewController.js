const { reviewCode } = require("../services/aiReview");

const {
    saveExperience,
    getRelevantExperiences
} = require("../services/hindsightService");

const Review = require("../models/Review");

async function createReview(req, res) {
    try {
        const { code, language = "python" } = req.body;

        if (!code || typeof code !== "string" || !code.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please submit source code."
            });
        }

        if (code.length > 30000) {
            return res.status(400).json({
                success: false,
                message: "Code exceeds the 30,000 character limit."
            });
        }

        console.log("[REVIEW] New submission from:", req.user.id);

        // STEP 1: Retrieve Hindsight memories
        let memories = [];

        try {
            memories = await getRelevantExperiences(
                `${language} code review debugging errors and solutions: ${code.slice(0, 1500)}`
            );
        } catch (error) {
            console.error("[MEMORY RECALL ERROR]:", error.message);
        }

        // STEP 2: Run AI review
        const result = await reviewCode({
            code,
            language,
            analyzerResults: [],
            previousExperiences: memories
        });

        const review = result.review;

        // STEP 3: Save experience to Hindsight
        let memorySaved = false;

        try {
            await saveExperience({
                language,
                code,
                issues: review.issues,
                rootCauses: review.issues
                    .map(issue => issue.rootCause)
                    .filter(Boolean)
                    .join("\n"),
                suggestions: review.issues
                    .map(issue => issue.suggestion)
                    .filter(Boolean)
                    .join("\n"),
                correctedCode: review.correctedCode,
                explanation: review.explanation
            });

            memorySaved = true;
        } catch (error) {
            console.error("[MEMORY SAVE ERROR]:", error.message);
        }

        // STEP 4: Save review in MongoDB
        const savedReview = await Review.create({
            user: req.user.id,
            code,
            language,
            summary: review.summary,
            overallStatus: review.overallStatus,
            issues: review.issues,
            correctedCode: review.correctedCode,
            explanation: review.explanation,
            bestPractices: review.bestPractices,
            memory: {
                memoriesRetrieved: memories.length,
                memorySaved,
                memoryUsed: review.memoryUsed
            }
        });

        // STEP 5: Return results
        return res.status(200).json({
            success: true,
            message: "Code review completed successfully.",
            reviewId: savedReview._id,
            memory: {
                memoriesRetrieved: memories.length,
                memorySaved,
                memoryUsed: review.memoryUsed
            },
            review
        });

    } catch (error) {
        console.error("[REVIEW CONTROLLER ERROR]:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete code review.",
            error: error.message
        });
    }
}

module.exports = { createReview };
const getReviewHistory = async (req, res) => {
    try {
        const reviews = await Review.find({
            user: req.user.id
        })
        
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: reviews.length,
            reviews
        });

    } catch (error) {
        console.error("Review history error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch review history."
        });
    }
};

module.exports.getReviewHistory = getReviewHistory;