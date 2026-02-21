#!/usr/bin/env node

/**
 * OpenAI API Key Diagnostic Tool
 * 
 * This script tests your OpenAI API key to determine:
 * 1. If the key is valid
 * 2. If you have quota/credits available
 * 3. What error you're actually getting
 * 
 * Usage: node check-openai-key.js
 */

const OPENAI_API_KEY = process.env.VITE_OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
    console.error("❌ ERROR: VITE_OPENAI_API_KEY not found in environment");
    console.log("\nPlease set it in your .env file:");
    console.log("VITE_OPENAI_API_KEY=sk-proj-...");
    process.exit(1);
}

console.log("🔍 Testing OpenAI API Key...\n");
console.log(`Key: ${OPENAI_API_KEY.substring(0, 20)}...${OPENAI_API_KEY.substring(OPENAI_API_KEY.length - 4)}`);
console.log("\n" + "=".repeat(60) + "\n");

async function testAPIKey() {
    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${OPENAI_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gpt-3.5-turbo",
                messages: [{ role: "user", content: "Hi" }],
                max_tokens: 5,
            }),
        });

        console.log(`Status Code: ${response.status} ${response.statusText}\n`);

        if (response.ok) {
            console.log("✅ SUCCESS! Your API key is working and has credits.\n");
            const data = await response.json();
            console.log("Response preview:", JSON.stringify(data, null, 2).substring(0, 200) + "...");
            return;
        }

        // Parse error response
        const errorBody = await response.json();
        console.log("Error Response Body:");
        console.log(JSON.stringify(errorBody, null, 2));
        console.log("\n" + "=".repeat(60) + "\n");

        // Analyze the error
        const errorCode = errorBody?.error?.code;
        const errorType = errorBody?.error?.type;
        const errorMessage = errorBody?.error?.message;

        if (response.status === 401) {
            console.log("❌ INVALID API KEY");
            console.log("\nYour API key is not valid or has been revoked.");
            console.log("Please check: https://platform.openai.com/api-keys");
        } else if (response.status === 429) {
            if (
                errorCode === "insufficient_quota" ||
                errorType === "insufficient_quota" ||
                errorMessage?.toLowerCase().includes("quota") ||
                errorMessage?.toLowerCase().includes("exceeded your current quota")
            ) {
                console.log("❌ QUOTA EXCEEDED");
                console.log("\nYour API key has NO CREDITS available.");
                console.log("\n📝 To fix this:");
                console.log("1. Go to: https://platform.openai.com/account/billing");
                console.log("2. Add a payment method");
                console.log("3. Purchase credits or set up auto-recharge");
                console.log("4. Wait a few minutes for the credits to be available");
            } else {
                console.log("⚠️ RATE LIMITED");
                console.log("\nYou're making too many requests too quickly.");
                console.log("This is temporary - wait a minute and try again.");
            }
        } else if (response.status === 402) {
            console.log("❌ PAYMENT REQUIRED");
            console.log("\nYour account needs payment setup.");
            console.log("Go to: https://platform.openai.com/account/billing");
        } else {
            console.log(`❌ ERROR ${response.status}`);
            console.log(`\nMessage: ${errorMessage}`);
        }

    } catch (error) {
        console.error("❌ NETWORK ERROR");
        console.error(error.message);
        console.log("\nCould not connect to OpenAI API.");
        console.log("Check your internet connection.");
    }
}

testAPIKey().then(() => {
    console.log("\n" + "=".repeat(60));
    console.log("Diagnostic complete.");
});
