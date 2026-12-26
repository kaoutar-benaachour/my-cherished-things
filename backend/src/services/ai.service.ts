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

type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

// Sends one request to Gemini and returns the text of its answer. Shared by
// every AI feature so the key, timeout and error handling live in one place.
async function callGemini(parts: GeminiPart[], responseSchema: object): Promise<unknown> {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, "AI features are not configured");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      // The key goes in a header, never in the URL (URLs end up in logs).
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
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
    throw new AppError(res.status, "The AI is busy right now. Try again in a minute.");
  }
  if (!res.ok) {
    console.error("Gemini request failed:", res.status, await res.text().catch(() => ""));
    throw new AppError(502, "The AI could not answer this request");
  }

  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text;
}

export async function suggestItemFromPhoto(image: Buffer, mimeType: string): Promise<ItemSuggestion> {
  const text = await callGemini(
    [
      { text: PROMPT },
      // The image bytes, turned into text (base64) so they fit in JSON.
      { inlineData: { mimeType, data: image.toString("base64") } },
    ],
    RESPONSE_SCHEMA,
  );
  return parseSuggestion(text);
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

// ---------------------------------------------------------------------------
// Search in plain language: Gemini turns a sentence into filters. It only sees
// the sentence, never the user's items; the filters are applied afterwards.

export interface SearchFilters {
  text?: string;
  category?: Category;
  location?: string;
  company?: string;
  minPrice?: number;
  maxPrice?: number;
  dateFrom?: string;
  dateTo?: string;
}

export const MAX_SEARCH_LENGTH = 200;

function searchPrompt(query: string, today: string) {
  return `You turn a search sentence about a personal inventory into filters.
Today is ${today}. Fill a field only when the sentence asks for it; set every other field to null.
- text: a specific object to look for in the item name or notes, such as "camera" or "lamp". Set it to null for
  vague words like "stuff", "things", "items" or "cheap", and never repeat the category, place or price in it
- category: one of the allowed categories, only if the sentence names that category itself (a lamp is not
  "Furniture" unless the sentence says furniture)
- location: where the item is kept, such as "office" or "garage"
- company: a client or company name
- minPrice / maxPrice: price limits in US dollars ("over 200" means minPrice 200, "between 100 and 300"
  means minPrice 100 and maxPrice 300)
- dateFrom / dateTo: purchase date limits as YYYY-MM-DD ("this year" means from January 1st)

Examples:
"electronics in the office over 200" -> category "Electronics", location "office", minPrice 200
"stuff from Acme between 100 and 300 dollars" -> company "Acme", minPrice 100, maxPrice 300
"a lamp for less than 50" -> text "lamp", maxPrice 50
"tools bought in 2024" -> category "Tools", dateFrom "2024-01-01", dateTo "2024-12-31"

Sentence: ${JSON.stringify(query)}`;
}

// Every field is required but may be null: the model then has to decide on
// each one, instead of stopping after the first filter it finds.
const SEARCH_FIELDS = ["text", "category", "location", "company", "minPrice", "maxPrice", "dateFrom", "dateTo"];
const SEARCH_SCHEMA = {
  type: "OBJECT",
  properties: {
    text: { type: "STRING", nullable: true },
    category: { type: "STRING", enum: [...CATEGORIES], nullable: true },
    location: { type: "STRING", nullable: true },
    company: { type: "STRING", nullable: true },
    minPrice: { type: "NUMBER", nullable: true },
    maxPrice: { type: "NUMBER", nullable: true },
    dateFrom: { type: "STRING", nullable: true },
    dateTo: { type: "STRING", nullable: true },
  },
  required: SEARCH_FIELDS,
  propertyOrdering: SEARCH_FIELDS,
};

export async function searchFiltersFromQuery(query: string, today = new Date()): Promise<SearchFilters> {
  const text = await callGemini([{ text: searchPrompt(query, today.toISOString().slice(0, 10)) }], SEARCH_SCHEMA);
  return parseSearchFilters(text);
}

const shortText = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, 60) : undefined;
const price = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const isoDate = (value: unknown) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
    ? value
    : undefined;

// Same rule as for suggestions: keep only values that make sense.
export function parseSearchFilters(text: unknown): SearchFilters {
  let raw: Record<string, unknown>;
  try {
    raw = typeof text === "string" ? JSON.parse(text) : {};
  } catch {
    throw new AppError(502, "The AI could not understand this search");
  }
  if (!raw || typeof raw !== "object") raw = {};

  // A real search word is short. A long "text" is usually the sentence copied
  // back, which would match nothing, so it is dropped.
  const searchText = shortText(raw.text);
  const filters: SearchFilters = {
    text: searchText && searchText.split(/\s+/).length <= 3 ? searchText : undefined,
    category: CATEGORIES.find((c) => c === raw.category),
    location: shortText(raw.location),
    company: shortText(raw.company),
    minPrice: price(raw.minPrice),
    maxPrice: price(raw.maxPrice),
    dateFrom: isoDate(raw.dateFrom),
    dateTo: isoDate(raw.dateTo),
  };

  // "between 500 and 100" still means 100 to 500.
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    [filters.minPrice, filters.maxPrice] = [filters.maxPrice, filters.minPrice];
  }
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    [filters.dateFrom, filters.dateTo] = [filters.dateTo, filters.dateFrom];
  }

  // Drop the empty fields so the client only receives real filters.
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined)) as SearchFilters;
}
