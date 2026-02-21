
// Load API key from environment variable - never hardcode secrets!
import 'dotenv/config';
const API_KEY = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';

const models = [
    'gemini-1.5-flash',
    'gemini-pro',
    'gemini-1.5-pro'
];

async function testModel(model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

    try {
        const response = await fetch(url, {
            method: 'POST',~
        headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hello" }] }]
            })
        });

    if (response.ok) {
        console.log(`✅ ${model} WORKS!`);
        return true;
    } else {
        console.log(`❌ ${model} Failed: ${response.status} - ${response.statusText}`);
        const text = await response.text();
        console.log(`   Response: ${text.substring(0, 200)}...`);
        return false;
    }
} catch (e) {
    console.log(`❌ ${model} Error: ${e.message}`);
    return false;
}
}

async function run() {
    console.log("Testing Gemini Models...");
    console.log("Using Key: " + API_KEY.substring(0, 10) + "...");

    for (const model of models) {
        await testModel(model);
    }
}

run();
