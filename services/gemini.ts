
import { GoogleGenAI } from "@google/genai";
import { PLANNER_SYSTEM_INSTRUCTION, REFINER_SYSTEM_INSTRUCTION, SEARCH_SYSTEM_INSTRUCTION } from "../constants";
import { Plan } from "../types";

export const callSearchAgent = async (task: string): Promise<{ text: string, urls: string[] }> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Find current best practices and technical context for: ${task}`,
      config: {
        systemInstruction: SEARCH_SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "";
    const urls = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => chunk.web?.uri)
      .filter(Boolean) || [];

    return { text, urls: Array.from(new Set(urls)) };
  } catch (error) {
    console.error("Search Agent failed:", error);
    throw new Error("Search Agent failed to retrieve information.");
  }
};

export const callPlannerAgent = async (task: string, searchContext: string): Promise<Plan> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Original Task: ${task}\n\nSearch Context: ${searchContext}`,
      config: {
        systemInstruction: PLANNER_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
      },
    });

    const result = JSON.parse(response.text || '{}');
    return result as Plan;
  } catch (error) {
    console.error("Planner Agent failed:", error);
    throw new Error("Planner Agent failed to build a logical plan.");
  }
};

export const callRefinerAgentStream = async (
  task: string, 
  plan: Plan, 
  searchContext: string,
  onChunk: (text: string) => void
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `
      User Task: ${task}
      Search Context: ${searchContext}
      Initial Plan: ${JSON.stringify(plan, null, 2)}
      
      Generate a comprehensive, high-quality technical report refining this plan.
    `;

    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        systemInstruction: REFINER_SYSTEM_INSTRUCTION,
      },
    });

    let fullText = "";
    for await (const chunk of responseStream) {
      const text = chunk.text || "";
      fullText += text;
      onChunk(fullText);
    }
    return fullText;
  } catch (error) {
    console.error("Refiner Agent failed:", error);
    throw new Error("Refiner Agent encountered an error during refinement.");
  }
};
