import dotenv from "dotenv";

dotenv.config();

// Tokens signed with a guessable fallback could be forged by anyone who reads
// this code, so refuse to start without real secrets.
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set`);
  }
  return value;
}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL || "",
  JWT_SECRET: required("JWT_SECRET"),
  JWT_REFRESH_SECRET: required("JWT_REFRESH_SECRET"),
  PORT: parseInt(process.env.PORT || "3000", 10),
  CORS_ORIGIN: process.env.CORS_ORIGIN || "",
  STORAGE_MODE: (process.env.STORAGE_MODE || "local") as "local" | "supabase",
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY || "",
  SUPABASE_BUCKET: process.env.SUPABASE_BUCKET || "photos",
  // Optional: AI suggestions are disabled when no key is set.
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
};
