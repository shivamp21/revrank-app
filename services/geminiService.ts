import { supabase } from "./supabase";
import { CarSpot } from "../types";

type EdgeResponse = {
  make: string;
  model: string;
  year: string;
  horsepower: number;
  zeroToSixty: string;
  valueTier: string;
  score: number;
  description: string;
};

const FALLBACK_RESPONSE: EdgeResponse = {
  make: "Unknown",
  model: "Unknown",
  year: "Unknown",
  horsepower: 0,
  zeroToSixty: "Unknown",
  valueTier: "Unknown",
  score: 0,
  description: "Unable to analyze this car.",
};

export const identifyCar = async (imageBase64: string): Promise<Partial<CarSpot>> => {
  if (!imageBase64) {
    throw new Error("No image provided for analysis.");
  }

  try {
    const { data, error } = await supabase.functions.invoke<EdgeResponse>("gemini-analyze", {
      body: { imageBase64 },
    });

    if (error) {
      console.error("Gemini edge function error:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      
      // Try to extract more details from the error
      let errorMessage = error.message || "Unable to analyze car. Please try again.";
      
      // Check if error has context with more details
      if (error.context && typeof error.context === 'object') {
        const context = error.context as any;
        if (context.body) {
          try {
            const errorBody = typeof context.body === 'string' ? JSON.parse(context.body) : context.body;
            if (errorBody.error || errorBody.details) {
              errorMessage = errorBody.error || errorBody.details || errorMessage;
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
      
      // Provide more helpful error messages
      if (error.message?.includes('non-2xx') || error.message?.includes('status code')) {
        errorMessage = "Car analysis service returned an error. Please check:\n1. Gemini API key is set in Supabase secrets\n2. API key is valid and has quota\n3. Function is deployed correctly";
      }
      
      throw new Error(errorMessage);
    }

    if (!data) {
      throw new Error("No data received from analysis service.");
    }

    const payload = data ?? FALLBACK_RESPONSE;

    return {
      make: payload.make,
      model: payload.model,
      year: payload.year,
      score: payload.score,
      description: payload.description,
      stats: {
        horsepower: payload.horsepower,
        zeroToSixty: payload.zeroToSixty,
        valueTier: payload.valueTier,
      },
    };
  } catch (err: any) {
    // If it's already a user-friendly error, re-throw it
    if (err.message && !err.message.includes('Edge Function') && !err.message.includes('non-2xx')) {
      throw err;
    }
    
    // Otherwise provide a helpful message
    console.error("Gemini service error:", err);
    throw new Error("Failed to connect to car analysis service. Please ensure:\n1. The Supabase edge function is deployed\n2. GEMINI_API_KEY secret is set\n3. The API key is valid");
  }
};
