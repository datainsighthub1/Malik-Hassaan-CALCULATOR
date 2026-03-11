import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function solveMathProblem(problem: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Solve this mathematical problem and return the result in a structured format. 
      Problem: ${problem}
      
      If it's a simple calculation, provide the numerical result.
      If it's a complex problem, provide a brief explanation and the final answer.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            result: { type: Type.STRING, description: "The final numerical or symbolic answer" },
            explanation: { type: Type.STRING, description: "A very brief step-by-step explanation (max 2 sentences)" },
            expression: { type: Type.STRING, description: "The mathematical expression used to solve it" }
          },
          required: ["result"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Math Error:", error);
    return { error: "Failed to solve problem. Please try again." };
  }
}
