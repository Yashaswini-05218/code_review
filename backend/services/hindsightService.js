
const { HindsightClient } = require("@vectorize-io/hindsight-client");
require("dotenv").config();

const BASE_URL = process.env.HINDSIGHT_BASE_URL;
const API_KEY = process.env.HINDSIGHT_API_KEY;
const BANK_ID = process.env.HINDSIGHT_BANK_ID || "devreview-memory";

if (!BASE_URL || !API_KEY) {
    throw new Error(
        "Hindsight configuration missing. Check backend/.env"
    );
}

const hindsight = new HindsightClient({
    baseUrl: BASE_URL,
    apiKey: API_KEY
});

// Save a debugging experience
async function saveExperience(experience) {
    try {
        const content = `
DevReview AI debugging experience

Programming language: ${experience.language}

Original code:
${experience.code}

Detected issues:
${JSON.stringify(experience.issues, null, 2)}

Root causes:
${experience.rootCauses || "Not specified"}

Suggested solutions:
${experience.suggestions || "Not specified"}

Corrected code:
${experience.correctedCode || "Not available"}

Explanation:
${experience.explanation || "Not available"}
`;

        await hindsight.retain(BANK_ID, content, {
            context: "Software debugging and code review",
            metadata: {
                source: "DevReview AI",
                language: experience.language || "unknown"
            }
        });

        console.log("[HINDSIGHT] Experience saved successfully.");

        return {
            success: true,
            message: "Debugging experience saved."
        };

    } catch (error) {
        console.error("[HINDSIGHT SAVE ERROR]:", error.message);
        throw error;
    }
}

// Retrieve previous debugging experiences
async function getRelevantExperiences(query) {
    try {
        const result = await hindsight.recall(
            BANK_ID,
            query,
            { budget: "low" }
        );

        const experiences = (result.results || []).map(memory => ({
            text: memory.text,
            type: memory.type
        }));

        console.log(
            `[HINDSIGHT] Retrieved ${experiences.length} memories.`
        );

        return experiences;

    } catch (error) {
        console.error("[HINDSIGHT RECALL ERROR]:", error.message);
        throw error;
    }
}

module.exports = {
    saveExperience,
    getRelevantExperiences
};
