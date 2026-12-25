
require("dotenv").config();

async function checkModels() {
    try {
        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        console.log("Checking available Gemini models...");

        const result = await ai.models.list();

        for await (const model of result) {
            if (model.supportedActions?.includes("generateContent")) {
                console.log(model.name);
            }
        }

    } catch (error) {
        console.error("MODEL LIST ERROR:", error.message);
    }
}

checkModels();
