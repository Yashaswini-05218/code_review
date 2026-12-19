
require("dotenv").config();

const Groq = require("groq-sdk");

async function testGroq() {
    console.log("Starting Groq API test...");

    try {
        const groq = new Groq({
            apiKey: process.env.GROQ_API_KEY
        });

        console.log("Sending request to Groq...");

        const response = await groq.chat.completions.create({
            model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "user",
                    content: "Explain what code review means in two sentences."
                }
            ],
            temperature: 0.2
        });

        console.log("\nGROQ RESPONSE:");
        console.log(response.choices[0].message.content);

    } catch (error) {
        console.error("\nGROQ ERROR:");
        console.error(error.message);
    }
}

testGroq();
