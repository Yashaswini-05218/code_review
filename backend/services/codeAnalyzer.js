
const { spawn } = require("child_process");

/**
 * Analyze Python code using Ruff.
 */
function analyzePythonCode(code) {
    return new Promise((resolve, reject) => {
        if (!code || typeof code !== "string") {
            return resolve({
                success: false,
                errors: ["Code cannot be empty"]
            });
        }

        const process = spawn("ruff", [
            "check",
            "--output-format",
            "json",
            "--stdin-filename",
            "submitted.py",
            "-"
        ]);

        let output = "";
        let errorOutput = "";

        process.stdout.on("data", (data) => {
            output += data.toString();
        });

        process.stderr.on("data", (data) => {
            errorOutput += data.toString();
        });

        process.on("error", (error) => {
            reject(new Error(`Ruff execution failed: ${error.message}`));
        });

        process.on("close", (exitCode) => {
            try {
                const issues = output.trim() ? JSON.parse(output) : [];

                resolve({
                    success: true,
                    language: "python",
                    issueCount: issues.length,
                    issues: issues.map((issue) => ({
                        code: issue.code,
                        message: issue.message,
                        line: issue.location?.row,
                        column: issue.location?.column,
                        severity: "warning"
                    })),
                    analyzerError: errorOutput || null
                });
            } catch (error) {
                reject(new Error("Unable to parse analyzer output"));
            }
        });

        process.stdin.end(code);
    });
}

module.exports = { analyzePythonCode };
