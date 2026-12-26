import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";

// Keep in sync with CATEGORIES in frontend/src/lib/inventory.ts.
export const CATEGORIES = [
  "Electronics",
  "Furniture",
  "Clothing",
  "Books",
  "Kitchen",
  "Tools",
  "Sports",
  "Collectibles",
  "Documents",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ItemSuggestion {
  name: string;
  category: Category;
  description: string;
  estimatedValue: number;
}

const PROMPT = `You help people catalogue their belongings. Look at the photo and identify the main object.
Return:
- name: a short item name of 2 to 5 words, such as "Vintage film camera"
- category: the best matching category from the allowed list
- description: one factual sentence about the item as it appears in the photo
- estimatedValue: a rough second-hand value in US dollars, or 0 if you cannot tell`;

// "Structured output": Gemini must reply with exactly this shape.
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    category: { type: "STRING", enum: [...CATEGORIES] },
    description: { type: "STRING" },
    estimatedValue: { type: "NUMBER" },
  },
  required: ["name", "category", "description", "estimatedValue"],
};

export async function suggestItemFromPhoto(image: Buffer, mimeType: string): Promise<ItemSuggestion> {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, "AI suggestions are not configured");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      // The key goes in a header, never in the URL (URLs end up in logs).
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              // The image bytes, turned into text (base64) so they fit in JSON.
              { inlineData: { mimeType, data: image.toString("base64") } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.2, // low = more consistent answers
        },
      }),
      signal: AbortSignal.timeout(25_000), // give up after 25 seconds
    });
  } catch {
    throw new AppError(502, "Could not reach the AI service. Try again later.");
  }

  // Free tier: 429 means the quota is used up (it never bills), and 503 means
  // the model is overloaded. Both pass, so tell the user to retry.
  if (res.status === 429 || res.status === 503) {
    throw new AppError(res.status, "AI suggestions are busy right now. Try again in a minute.");
  }
  if (!res.ok) {
    console.error("Gemini request failed:", res.status, await res.text().catch(() => ""));
    throw new AppError(502, "Could not get a suggestion for this photo");
  }

  const data = await res.json();
  return parseSuggestion(data?.candidates?.[0]?.content?.parts?.[0]?.text);
}

// Never trust model output blindly: check every field.
export function parseSuggestion(text: unknown): ItemSuggestion {
  let raw: Record<string, unknown>;
  try {
    raw = typeof text === "string" ? JSON.parse(text) : {};
  } catch {
    raw = {};
  }

  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 80) : "";
  if (!name) {
    throw new AppError(502, "Could not get a suggestion for this photo");
  }

  const category = CATEGORIES.find((c) => c === raw.category) ?? "Other";
  const description = typeof raw.description === "string" ? raw.description.trim().slice(0, 300) : "";
  const value =
    typeof raw.estimatedValue === "number" && Number.isFinite(raw.estimatedValue) ? raw.estimatedValue : 0;

  return {
    name,
    category,
    description,
    estimatedValue: Math.max(0, Math.round(value * 100) / 100),
  };
}
