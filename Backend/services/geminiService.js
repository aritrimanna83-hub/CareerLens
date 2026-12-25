
const generateText = async (prompt) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing from the environment.");
    }

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    });

    console.log("Sending request to Gemini...");

    const response = await Promise.race([
        ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
            contents: prompt,
            config: {
                maxOutputTokens: 1500
            }
        }),
        new Promise((_, reject) =>
            setTimeout(
                () => reject(new Error("Gemini API request timed out after 30 seconds.")),
                30000
            )
        )
    ]);

    if (!response.text) {
        throw new Error("Gemini returned an empty response.");
    }

    console.log("Gemini response received successfully.");

    return response.text;
};

module.exports = { generateText };
