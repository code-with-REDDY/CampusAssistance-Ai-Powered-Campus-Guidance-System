
const API_KEY = process.env.VITE_GEMINI_API_KEY || '';
const models = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-pro'];

async function check() {
    console.log("Checking key: " + API_KEY.slice(0, 10) + "...");
    for (const m of models) {
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: "hi" }] }] })
            });
            console.log(`${m}: ${res.status} ${res.statusText}`);
            if (res.ok) {
                console.log(`>>> WORKING MODEL FOUND: ${m} <<<`);
                return;
            }
        } catch (e) { console.log(`${m} Error: ${e.message}`); }
    }
}
check();
