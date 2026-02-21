
const API_KEY = process.env.VITE_GEMINI_API_KEY;

async function listModels() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

    try {
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            console.log("Available Models:");
            data.models.forEach(m => console.log(`- ${m.name}`));
        } else {
            console.log(`Failed to list models: ${response.status}`);
            console.log(await response.text());
        }
    } catch (e) {
        console.log("Error: " + e.message);
    }
}

listModels();
