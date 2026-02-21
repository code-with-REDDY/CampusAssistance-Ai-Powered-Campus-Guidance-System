
const API_KEY = process.env.VITE_GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

const candidateModels = [
    'gemini-1.5-flash',
    'gemini-1.5-flash-001',
    'gemini-1.5-flash-002',
    'gemini-1.5-pro',
    'gemini-1.5-pro-001',
    'gemini-1.0-pro',
    'gemini-pro',
    'gemini-2.0-flash',
    'gemini-2.0-flash-exp',
    'gemini-2.0-flash-001'
];

async function testModel(model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

    console.log(`Testing ${model}...`);
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hello, just say hi." }] }]
            })
        });

        if (response.ok) {
            console.log(`✅ SUCCESS: ${model} is working!`);
            return true;
        } else {
            const status = response.status;
            let errorBody = '';
            try { errorBody = await response.text(); } catch (e) { }

            console.log(`❌ FAILED: ${model} - Status: ${status}`);
            if (status === 404) console.log("   -> Model not found or endpoint incorrect.");
            if (status === 403) console.log("   -> Access denied (Forbidden).");
            // console.log(`   Body: ${errorBody.substring(0, 100)}`);
            return false;
        }
    } catch (e) {
        console.log(`❌ ERROR: ${model} - ${e.message}`);
        return false;
    }
}

async function findWorkingModel() {
    console.log("Searching for a working Gemini model...");
    console.log(`Using Key: ${API_KEY.substring(0, 8)}...`);

    for (const model of candidateModels) {
        const works = await testModel(model);
        if (works) {
            console.log(`\n🎉 FOUND WORKING MODEL: ${model}`);
            console.log(`PLEASE UPDATE YOUR CODE TO USE: ${model}`);
            return;
        }
    }
    console.log("\n❌ NO WORKING MODELS FOUND. Please check your API key validity.");
}

findWorkingModel();
