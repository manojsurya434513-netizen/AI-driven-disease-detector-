
import { GoogleGenAI, Type } from "@google/genai";
import type { GeolocationCoordinates, Diagnosis, Specialist } from '../types';

const getAi = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const getDiagnosis = async (symptoms: string): Promise<Diagnosis> => {
    const ai = getAi();
    const model = 'gemini-2.5-flash';

    const prompt = `
        Analyze the following symptoms and provide a potential diagnosis.
        Symptoms: "${symptoms}"
        
        IMPORTANT: You are an AI assistant. Your analysis is for informational purposes only and is not a substitute for professional medical advice. Always consult a qualified healthcare provider for any health concerns.
        
        Based on the symptoms, provide:
        1. A list of possible conditions, each with a name, a brief description, and an estimated severity (Low, Medium, High, Critical).
        2. A recommendation for the type of medical specialist to consult (e.g., "Cardiologist", "Dermatologist", "General Practitioner").
        3. A clear disclaimer stating this is not a medical diagnosis.
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        possibleConditions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING, description: "The name of the possible medical condition." },
                                    description: { type: Type.STRING, description: "A brief, easy-to-understand description of the condition." },
                                    severity: { type: Type.STRING, description: "Estimated severity: Low, Medium, High, or Critical." }
                                },
                                required: ["name", "description", "severity"]
                            }
                        },
                        recommendedSpecialist: {
                            type: Type.STRING,
                            description: "The type of medical specialist recommended for these symptoms."
                        },
                        disclaimer: {
                            type: Type.STRING,
                            description: "A mandatory disclaimer about the informational nature of this analysis."
                        }
                    },
                    required: ["possibleConditions", "recommendedSpecialist", "disclaimer"]
                },
            },
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as Diagnosis;

    } catch (error) {
        console.error("Error getting diagnosis from Gemini:", error);
        throw new Error("Failed to analyze symptoms. The AI model may be temporarily unavailable.");
    }
};


export const findNearbySpecialists = async (specialistType: string, location: GeolocationCoordinates): Promise<Specialist[]> => {
    const ai = getAi();
    const model = 'gemini-2.5-flash';
    
    const prompt = `Find nearby ${specialistType}s.`;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                tools: [{ googleMaps: {} }],
                toolConfig: {
                    retrievalConfig: {
                        latLng: {
                            latitude: location.latitude,
                            longitude: location.longitude
                        }
                    }
                }
            },
        });

        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        
        if (!groundingChunks || groundingChunks.length === 0) {
            return [];
        }

        const specialists: Specialist[] = groundingChunks
            .filter(chunk => chunk.maps)
            .map(chunk => ({
                title: chunk.maps.title || 'Unknown Specialist',
                uri: chunk.maps.uri || '',
                placeId: chunk.maps.placeId
            }));

        return specialists;

    } catch (error) {
        console.error("Error finding specialists with Gemini:", error);
        throw new Error("Failed to find nearby specialists. Please ensure location services are enabled and try again.");
    }
};
