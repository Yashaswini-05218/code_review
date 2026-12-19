
const { analyzePythonCode } = require("./services/codeAnalyzer");

const sampleCode = `
def calculate_total(price, quantity)
    total = price * quantity
    return total

print(calculate_total(100, 5))
`;

async function testAnalyzer() {
    try {
        const result = await analyzePythonCode(sampleCode);

        console.log("CODE ANALYSIS RESULT:");
        console.log(JSON.stringify(result, null, 2));

    } catch (error) {
        console.error(error.message);
    }
}

testAnalyzer();
