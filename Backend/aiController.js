
const { generateText } = require("./services/geminiService");

const testGemini = async (req, res) => {
    try {
        const response = await generateText(
            "Reply with exactly: CareerLens Gemini AI connection successful!"
        );

        res.status(200).json({
            success: true,
            message: "Gemini connected successfully!",
            model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
            response
        });

    } catch (error) {
        console.error("Gemini connection error:", error);

        res.status(500).json({
            success: false,
            message: "Gemini request failed. Check the backend terminal for details."
        });
    }
};

module.exports = { testGemini };
