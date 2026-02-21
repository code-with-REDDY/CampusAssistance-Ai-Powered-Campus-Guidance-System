import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
    console.error("No API Key found");
    process.exit(1);
}

const candidates = [
    'gemini-2.0-flash',
    'gemini-2.0-flash-exp',
    'gemini-1.5-pro',
    'gemini-1.5-flash',
    'gemini-pro',
    'gemini-2.5-flash' // Just in case
];

async function testGeneration(modelName) {
    console.log(`Checking ${modelName}...`);
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: 'Yi' }] }]
            })
        });

        if (response.ok) {
            console.log(`✅ MATCH: ${modelName} works!`);
            return modelName;
        } else {
            // console.log(`❌ ${modelName} failed: ${response.status}`);
            return null;
        }
    } catch (e) {
        return null;
    }
}

(async () => {
    let working = [];
    for (const m of candidates) {
        if (await testGeneration(m)) working.push(m);
    }
    console.log("WORKING MODELS:", working.join(", "));
})();
