
import fs from 'fs';

const API_KEY = process.env.VITE_GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

async function listModels() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

    try {
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            const names = data.models.map(m => m.name);
            fs.writeFileSync('models_list.json', JSON.stringify(names, null, 2));
            console.log("Written to models_list.json");
        } else {
            console.log(`Failed: ${response.status}`);
        }
    } catch (e) {
        console.log("Error: " + e.message);
    }
}

listModels();
