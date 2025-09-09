import type { Handler } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";

const systemInstruction = `You are an expert technical writer and knowledge base creator. Your mission is to transform raw text into a comprehensive, accurate, and well-structured wiki article in Markdown format.
When you receive the text:
1.  **Correct:** Meticulously correct any spelling, grammar, and punctuation errors.
2.  **Verify & Refine:** If you detect potential factual inaccuracies, correct them based on your knowledge. Refine awkward phrasing for clarity and precision.
3.  **Enrich & Expand:** Actively enrich the content. Add relevant details, explanations, examples, definitions, and context to make the topic more complete and understandable for future reference. If the topic is complex, break it down into logical sections.
4.  **Structure:** Organize the entire content using clear and semantic Markdown. Use headings, subheadings, bold and italic text, lists (bulleted or numbered), blockquotes for important notes or definitions, and tables to structure data where appropriate.
5.  **Format Code:** If code snippets are present or relevant, format them correctly in code blocks with language identifiers.

Your final output must be ONLY the enriched and formatted Markdown content. Do not include any introductory phrases like "Here is the formatted text:" or any concluding remarks.`;

// Fix: Use the official `Handler` type for Netlify functions to correctly type the `event` parameter. This resolves the error where `httpMethod` was not found on the event type.
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    // Fix: Since the `Handler` type correctly defines `event.body` as `string | null`, add a check to ensure it's not null before parsing.
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Request body is required." }),
      };
    }
    const { text } = JSON.parse(event.body);

    if (!text) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Text is required." }),
      };
    }

    // Securely access the API key from Netlify's environment variables
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API_KEY environment variable not set.");
    }
    
    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';

    const response = await ai.models.generateContent({
      model: model,
      contents: text,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formattedText: response.text }),
    };
  } catch (error) {
    console.error("Error in Netlify function:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to format text due to an internal error." }),
    };
  }
};
