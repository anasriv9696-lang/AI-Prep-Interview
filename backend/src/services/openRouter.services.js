import axios from "axios";

/**
 * Call OpenRouter chat completions API and return the assistant message text.
 */
export const askAI = async (messages) => {
    try {
        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            throw new Error("Messages array is empty.");
        }

        if (!process.env.OPENROUTER_API_KEY) {
            throw new Error("OPENROUTER_API_KEY is not configured.");
        }

        const response = await axios.post(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                model: "nvidia/nemotron-3-ultra-550b-a55b:free",
                messages,
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json",
                },
                timeout: 45000,
            }
        );

        const content = response?.data?.choices?.[0]?.message?.content;
        if (!content || !content.trim()) {
            throw new Error("AI returned empty response.");
        }
        return content;
    } catch (error) {
        console.error("openRouter Error:", error.response?.data || error.message);
        throw new Error(
            error.response?.data?.error?.message || error.message || "OpenRouter API Error"
        );
    }
};

/**
 * Safely extract and parse a JSON object from an LLM response that may include
 * markdown code fences or surrounding prose.
 */
export const extractJsonFromAI = (rawText) => {
    if (!rawText || typeof rawText !== "string") {
        throw new Error("Empty AI response.");
    }

    const cleaned = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        const firstBrace = cleaned.indexOf("{");
        const lastBrace = cleaned.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            const candidate = cleaned.slice(firstBrace, lastBrace + 1);
            return JSON.parse(candidate);
        }
        throw new Error("AI response did not contain valid JSON.");
    }
};
