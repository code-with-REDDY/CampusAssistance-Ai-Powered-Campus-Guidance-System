
const API_KEY = process.env.VITE_GEMINI_API_KEY || '';

// Prioritize testing newer models that are likely to be available
const models = [
    'gemini-1.5-flash',
    'gemini-1.5-flash-001',
    'gemini-2.0-flash',
    'gemini-pro'
];

async function testModel(model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hello" }] }]
            })
        });

        if (response.ok) {
            console.log(`✅ ${model} WORKS!`);
            return true;
        } else {
            console.log(`❌ ${model} Failed: ${response.status}`);
            return false;
        }
    } catch (e) {
        console.log(`❌ ${model} Error: ${e.message}`);
        return false;
    }
}

async function run() {
    console.log("Testing models with NEW key...");
    for (const model of models) {
        if (await testModel(model)) return; // Stop at first working model
    }
}

run();
