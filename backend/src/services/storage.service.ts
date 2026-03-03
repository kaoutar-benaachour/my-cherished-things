import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";

const UPLOADS_DIR = path.resolve("uploads");

// Supabase client (only initialized when STORAGE_MODE=supabase)
const supabase =
  env.STORAGE_MODE === "supabase"
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY)
    : null;

function generateKey(originalName: string): string {
  const ext = path.extname(originalName);
  const id = crypto.randomUUID();
  return `photos/${id}${ext}`;
}

export async function uploadFile(
  buffer: Buffer,
  originalName: string,
  contentType: string
): Promise<{ key: string; url: string }> {
  const key = generateKey(originalName);

  if (env.STORAGE_MODE === "supabase" && supabase) {
    const { error } = await supabase.storage
      .from(env.SUPABASE_BUCKET)
      .upload(key, buffer, { contentType, upsert: true });

    if (error) throw new Error(`Upload failed: ${error.message}`);

    const { data } = supabase.storage
      .from(env.SUPABASE_BUCKET)
      .getPublicUrl(key);

    return { key, url: data.publicUrl };
  }

  // Local storage fallback
  const filePath = path.join(UPLOADS_DIR, key.replace("photos/", ""));
  await fs.writeFile(filePath, buffer);
  return { key, url: `/uploads/${key.replace("photos/", "")}` };
}

export async function deleteFile(key: string): Promise<void> {
  if (env.STORAGE_MODE === "supabase" && supabase) {
    const { error } = await supabase.storage
      .from(env.SUPABASE_BUCKET)
      .remove([key]);

    if (error) throw new Error(`Delete failed: ${error.message}`);
    return;
  }

  // Local storage fallback
  const filePath = path.join(UPLOADS_DIR, key.replace("photos/", ""));
  await fs.unlink(filePath).catch(() => {});
}
