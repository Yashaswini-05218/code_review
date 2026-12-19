

const { reviewCode } = require("./services/aiReview");

const {
    saveExperience,
    getRelevantExperiences
} = require("./services/hindsightService");

async function testAI() {
    const sampleCode = `
def calculate_total(price, quantity)
    total = price * quantity
    return total

print(calculate_total(100, "5"))
`;

    try {
        console.log("====================================");
        console.log("DEVREVIEW AI + HINDSIGHT TEST");
        console.log("====================================");

        // STEP 1: Retrieve memories
        console.log("\n1. Retrieving previous experiences...");

        const memories = await getRelevantExperiences(
            "Python syntax errors, missing colon in function definition and type errors"
        );

        console.log("Retrieved memories:", memories.length);
        console.log(JSON.stringify(memories, null, 2));

        // STEP 2: Review code using Groq
        console.log("\n2. Sending code and memories to Groq...");

        const result = await reviewCode({
            code: sampleCode,
            language: "python",
            analyzerResults: [],
            previousExperiences: memories
        });

        const review = result.review;

        console.log("\n3. AI REVIEW RESULT:");
        console.log(review.summary);

        console.log("\nDetected Issues:");
        console.log(JSON.stringify(review.issues, null, 2));

        console.log("\nCorrected Code:");
        console.log(review.correctedCode);

        // STEP 3: Save new experience
        console.log("\n4. Saving new experience to Hindsight...");

        await saveExperience({
            language: "python",
            code: sampleCode,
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

        console.log("\n====================================");
        console.log("INTEGRATED TEST COMPLETED");
        console.log("====================================");

    } catch (error) {
        console.error("\nTEST FAILED:");
        console.error(error.message);
    }
}

testAI();
