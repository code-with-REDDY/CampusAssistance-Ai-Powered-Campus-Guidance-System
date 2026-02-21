// Test script for Gemini API
const GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:streamGenerateContent';

async function testGeminiAPI() {
    const contents = [
        {
            role: 'user',
            parts: [{ text: 'Hello, how are you?' }]
        }
    ];

    try {
        console.log('Testing Gemini API...');
        console.log('URL:', `${GEMINI_API_URL}?key=AIza...`);

        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents })
        });

        console.log('Status:', response.status);
        console.log('Status Text:', response.statusText);

        const text = await response.text();
        console.log('Response (first 1000 chars):', text.substring(0, 1000));

        if (!response.ok) {
            console.error('\n❌ ERROR - Full response:');
            console.error(text);
        } else {
            console.log('\n✅ SUCCESS!');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    }
}

testGeminiAPI();
