
const Groq = require("groq-sdk");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables
dotenv.config({
    path: path.resolve(__dirname, "../.env")
});

// Initialize Groq
if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing in backend/.env");
}

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const MODEL =
    process.env.GROQ_MODEL || "openai/gpt-oss-120b";

// Limit Hindsight memories to reduce Groq input tokens.
function compactMemories(memories = []) {
    return memories.slice(0, 5).map((memory) => {
        let content = "";

        if (typeof memory === "string") {
            content = memory;
        } else if (memory && typeof memory === "object") {
            content =
                memory.text ||
                memory.content ||
                memory.experience ||
                JSON.stringify(memory);
        } else {
            content = String(memory);
        }

        return {
            text: String(content).slice(0, 600)
        };
    });
}

// Limit static analyzer findings.
function compactAnalyzerResults(results = []) {
    return results.slice(0, 8).map((result) => {
        const content =
            typeof result === "string"
                ? result
                : JSON.stringify(result);

        return {
            finding: String(content).slice(0, 500)
        };
    });
}
/**
 * Extract JSON safely from AI response.
 */
function extractJSON(response) {
    if (!response || typeof response !== "string") {
        throw new Error("Empty AI response.");
    }

    // Remove markdown code fences if present
    let cleaned = response
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    // Try direct parsing first
    try {
        return JSON.parse(cleaned);
    } catch (_) {
        // Find JSON object boundaries
    }

    const start = cleaned.indexOf("{");

    if (start === -1) {
        throw new Error("No JSON object found in AI response.");
    }

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < cleaned.length; i++) {
        const char = cleaned[i];

        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (char === "\\") {
                escaped = true;
            } else if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
        } else if (char === "{") {
            depth++;
        } else if (char === "}") {
            depth--;

            if (depth === 0) {
                return JSON.parse(cleaned.slice(start, i + 1));
            }
        }
    }

    throw new Error("AI returned incomplete or malformed JSON.");
}


/**
 * Validate AI review structure.
 */
function validateReview(review) {
    if (!review || typeof review !== "object") {
        throw new Error("Invalid AI review object.");
    }

    if (typeof review.summary !== "string") {
        throw new Error("Missing review summary.");
    }

    if (!Array.isArray(review.issues)) {
        throw new Error("Issues must be an array.");
    }

    if (typeof review.correctedCode !== "string") {
        throw new Error("Corrected code must be a string.");
    }

    if (!["issues_found", "no_issues"].includes(review.overallStatus)) {
        throw new Error("Invalid overallStatus.");
    }

    return review;
}


/**
 * Generate AI code review.
 */
async function reviewCode({
    code,
    language = "python",
    analyzerResults = [],
    previousExperiences = []
}) {

    if (!code || typeof code !== "string") {
        throw new Error("Please provide valid source code.");
    }

    if (code.length > 30000) {
        throw new Error("Code is too large. Maximum 30,000 characters.");
    }

    const systemPrompt = `
You are DevReview AI, an expert software code reviewer.

Analyze submitted source code for:

1. Syntax errors
2. Logical errors
3. Runtime errors
4. Type errors
5. Security vulnerabilities
6. Performance problems
7. Code quality issues
8. Best practices

Use static analyzer results and previous debugging experiences
as supporting information.

Do not blindly copy previous solutions.
Verify every finding against the submitted code.
Do not invent errors.

IMPORTANT OUTPUT RULES:

Return ONLY one valid JSON object.
Do not use Markdown.
Do not include explanations outside JSON.
Escape all special characters inside JSON strings.
Never leave trailing commas.
Never truncate correctedCode.
Use double quotes for JSON keys and string values.

Required structure:

{
  "summary": "Short review summary",
  "language": "Python",
  "overallStatus": "issues_found",
  "issues": [
    {
      "title": "Error title",
      "category": "Syntax Error",
      "severity": "High",
      "line": 1,
      "description": "What is wrong",
      "rootCause": "Why it happened",
      "suggestion": "How to fix it"
    }
  ],
  "correctedCode": "Complete corrected source code",
  "explanation": "Explanation of corrections",
  "bestPractices": [
    "Recommendation"
  ],
  "memoryUsed": false
}

Rules:
- Severity: Critical, High, Medium or Low.
- overallStatus: issues_found or no_issues.
- issues must always be an array.
- correctedCode must contain the complete corrected program.
- Preserve the original program's intended functionality.
- Do not claim code was fixed unless the correction is valid.
- If no issues exist, use an empty issues array.
- memoryUsed must be true only when previous experiences
  materially helped the review.
`;

    
    const limitedMemories = compactMemories(previousExperiences);
const limitedAnalyzerResults = compactAnalyzerResults(analyzerResults);

const userPrompt = `
PROGRAMMING LANGUAGE:
${language}

SUBMITTED SOURCE CODE:
${code}

STATIC ANALYZER RESULTS:
${JSON.stringify(limitedAnalyzerResults)}

PREVIOUS DEBUGGING EXPERIENCES:
${JSON.stringify(limitedMemories)}

Review the submitted program and return the required JSON object.

IMPORTANT:
- Report only genuine errors.
- Return a maximum of 8 important issues.
- Keep explanations concise.
- Return the complete corrected source code.
- Return valid JSON only.
`;

    try {

        console.log("[GROQ] Starting code review...");
        console.log("[GROQ] Model:", MODEL);
const estimatedInputChars =
    systemPrompt.length + userPrompt.length;

console.log("[GROQ] Input characters:", estimatedInputChars);
console.log("[HINDSIGHT] Memories included:", limitedMemories.length);
console.log("[ANALYZER] Findings included:", limitedAnalyzerResults.length);
        const completion = await groq.chat.completions.create({

            model: MODEL,

            messages: [
                {
                    role: "system",
                    content: systemPrompt
                },
                {
                    role: "user",
                    content: userPrompt
                }
            ],

            temperature: 0.1,

            max_tokens: 12000

        });

        const choice = completion.choices?.[0];

const response = choice?.message?.content;

if (!response) {
    throw new Error("Groq returned an empty response.");
}

console.log("[GROQ] Response received.");
if (choice.finish_reason === "length") {
    throw new Error(
        "Groq reached its output-token limit. Try reducing the submitted code size."
    );
}
console.log("[GROQ] Finish reason:", choice.finish_reason);
console.log("[GROQ] Response length:", response.length);

let review;

try {
    review = validateReview(extractJSON(response));
} catch (parseError) {
    console.error("[GROQ] JSON parsing failed:");
    console.error(parseError.message);

    console.error("[GROQ] Raw response preview:");
    console.error(response.slice(0, 4000));

    throw parseError;
}

console.log("[GROQ] JSON validation successful.");
console.log("[GROQ] Issues found:", review.issues.length);

       

        return {
            success: true,
            provider: "Groq",
            model: MODEL,
            review
        };

    } catch (error) {

        console.error(
            "[AI REVIEW ERROR]:",
            error.message
        );

        throw new Error(
            `AI code review failed: ${error.message}`
        );
    }
}


module.exports = {
    reviewCode
};
