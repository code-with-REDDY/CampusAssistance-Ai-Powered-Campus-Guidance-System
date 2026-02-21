
const API_KEY = process.env.VITE_GEMINI_API_KEY;

async function testV1() {
    console.log("Testing gemini-1.5-flash with v1 API...");
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${API_KEY}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hi" }] }]
            })
        });

        if (response.ok) {
            console.log("✅ v1/gemini-1.5-flash WORKS!");
        } else {
            console.log(`❌ Failed: ${response.status}`);
            console.log(await response.text());
        }
    } catch (e) {
        console.log(`❌ Error: ${e.message}`);
    }
}

testV1();
