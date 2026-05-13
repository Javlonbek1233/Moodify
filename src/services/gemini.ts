import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface MoodResult {
  mood: string;
  explanation: string;
  color: string;
  genres: string[];
  energy: number;
  valence: number;
}

export async function analyzeMood(text: string): Promise<MoodResult> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the mood of the following text and provide a recommendation.
    Text: "${text}"`,
    config: {
      systemInstruction: "You are an expert music curator. Analyze the user's input and determine their mood. Provide a primary mood label, a short empathetic explanation starting with 'Because You Feel...', a suggested neon color hex code for the UI, a list of 5 music genres that fit this mood, and estimated Spotify energy/valence values (0.0 to 1.0).",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          mood: { type: Type.STRING },
          explanation: { type: Type.STRING },
          color: { type: Type.STRING },
          genres: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          energy: { type: Type.NUMBER },
          valence: { type: Type.NUMBER }
        },
        required: ["mood", "explanation", "color", "genres", "energy", "valence"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
}
