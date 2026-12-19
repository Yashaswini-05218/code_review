
const {
    saveExperience,
    getRelevantExperiences
} = require("./services/hindsightService");

async function testHindsight() {

    console.log("================================");
    console.log("   DEVREVIEW HINDSIGHT TEST");
    console.log("================================");

    try {

        // 1. Save a previous debugging experience
        console.log("\n1. Saving debugging experience...");

        const experience = {
            language: "python",

            code: `
def calculate_total(price, quantity)
    return price * quantity
`,

            issues: [
                {
                    title: "Missing colon",
                    category: "Syntax Error",
                    severity: "High"
                }
            ],

            rootCauses: "Missing colon after function definition.",

            suggestions: "Add a colon after the function parameters.",

            correctedCode: `
def calculate_total(price, quantity):
    return price * quantity
`,

            explanation: "Added the missing colon."
        };

        const saveResult = await saveExperience(experience);

        console.log(saveResult);

        // 2. Retrieve a similar experience
        console.log("\n2. Retrieving previous experiences...");

        const memories = await getRelevantExperiences(
            "Python function definition missing colon syntax error"
        );

        console.log("\nRETRIEVED MEMORIES:");

        console.log(JSON.stringify(memories, null, 2));

        console.log("\n================================");
        console.log("       TEST COMPLETED");
        console.log("================================");

    } catch (error) {

        console.error("\nTEST FAILED:");
        console.error(error.message);

    }
}

testHindsight();
