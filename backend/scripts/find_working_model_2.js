
const API_KEY = process.env.VITE_GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

const candidateModels = [
    "gemini-flash-latest",
    "gemini-pro-latest",
    "gemini-2.0-flash-lite",
    "gemini-2.0-flash-lite-001",
    "gemini-2.0-flash",
    "gemini-2.0-flash-001",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-exp-1206"
];

async function testModel(model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

    console.log(`Testing ${model}...`);
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hello" }] }]
            })
        });

        if (response.ok) {
            console.log(`✅ SUCCESS: ${model} is working!`);
            return true;
        } else {
            console.log(`❌ FAILED: ${model} - Status: ${response.status} ${response.statusText}`);
            return false;
        }
    } catch (e) {
        console.log(`❌ ERROR: ${model} - ${e.message}`);
        return false;
    }
}

async function findWorkingModel() {
    console.log("Searching for a working Gemini model from available list...");

    for (const model of candidateModels) {
        const works = await testModel(model);
        if (works) {
            console.log(`\n🎉 FOUND WORKING MODEL: ${model}`);
            console.log(`PLEASE UPDATE YOUR CODE TO USE: ${model}`);
            return;
        }
    }
    console.log("\n❌ NO WORKING MODELS FOUND.");
}

findWorkingModel();
