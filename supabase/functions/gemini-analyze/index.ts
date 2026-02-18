// Supabase Edge Function: Gemini Analyze
// Proxies image analysis requests to Google's Gemini API

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

type CarAnalysis = {
  make: string;
  model: string;
  year: string;
  horsepower: number;
  zeroToSixty: string;
  valueTier: string;
  score: number;
  description: string;
};

const DEFAULT_ANALYSIS: CarAnalysis = {
  make: "Unknown",
  model: "Unknown",
  year: "Unknown",
  horsepower: 0,
  zeroToSixty: "Unknown",
  valueTier: "Unknown",
  score: 0,
  description: "Unable to analyze this photo.",
};

const buildPrompt = () => `
Identify the car in this image and respond with strict JSON.
Fields:
- make (string)
- model (string)
- year (string, approximate if unsure)
- horsepower (integer, estimate)
- zeroToSixty (string, e.g. "3.2s")
- valueTier (Economy|Premium|Luxury|Supercar|Hypercar)
- score (integer 0-100 RevRank score based on rarity and desirability)
- description (short punchy sentence)

If no car is detected, set make/model "Unknown" and score 0.
`;

const parseGeminiJson = (rawText: string | undefined): CarAnalysis => {
  if (!rawText) return DEFAULT_ANALYSIS;

  try {
    const parsed = JSON.parse(rawText);
    return {
      make: parsed.make ?? DEFAULT_ANALYSIS.make,
      model: parsed.model ?? DEFAULT_ANALYSIS.model,
      year: parsed.year ?? DEFAULT_ANALYSIS.year,
      horsepower: Number(parsed.horsepower) || DEFAULT_ANALYSIS.horsepower,
      zeroToSixty: parsed.zeroToSixty ?? DEFAULT_ANALYSIS.zeroToSixty,
      valueTier: parsed.valueTier ?? DEFAULT_ANALYSIS.valueTier,
      score: Number(parsed.score) || DEFAULT_ANALYSIS.score,
      description: parsed.description ?? DEFAULT_ANALYSIS.description,
    };
  } catch {
    return DEFAULT_ANALYSIS;
  }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { imageBase64 } = await req.json();

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: "imageBase64 is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "GEMINI_API_KEY is not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const base64Data = imageBase64.split(",")[1] || imageBase64;

    const aiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent" +
        `?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: "image/jpeg",
                    data: base64Data,
                  },
                },
                {
                  text: buildPrompt(),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            response_mime_type: "application/json",
          },
        }),
      },
    );

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("Gemini API error:", errorText);
      let errorDetails = errorText;
      try {
        const errorJson = JSON.parse(errorText);
        errorDetails = errorJson.error?.message || errorJson.message || errorText;
      } catch {
        // Keep original error text if not JSON
      }
      return new Response(
        JSON.stringify({ 
          error: "Gemini request failed", 
          details: errorDetails,
          status: aiResponse.status 
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const data = (await aiResponse.json()) as GeminiResponse;
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const analysis = parseGeminiJson(rawText);

    return new Response(
      JSON.stringify(analysis),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Edge function error:", error);
    return new Response(
      JSON.stringify({ error: "Unexpected server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

