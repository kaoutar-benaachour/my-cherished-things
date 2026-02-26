import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";

const UPLOADS_DIR = path.resolve("uploads");

// S3 client (only initialized when STORAGE_MODE=s3)
let s3: S3Client | null = null;
if (env.STORAGE_MODE === "s3") {
  s3 = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: "auto",
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY,
      secretAccessKey: env.S3_SECRET_KEY,
    },
  });
}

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

  if (env.STORAGE_MODE === "s3" && s3) {
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
    return { key, url: `${env.S3_PUBLIC_URL}/${key}` };
  }

  // Local storage fallback
  const filePath = path.join(UPLOADS_DIR, key.replace("photos/", ""));
  await fs.writeFile(filePath, buffer);
  return { key, url: `/uploads/${key.replace("photos/", "")}` };
}

export async function deleteFile(key: string): Promise<void> {
  if (env.STORAGE_MODE === "s3" && s3) {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
      })
    );
    return;
  }

  // Local storage fallback
  const filePath = path.join(UPLOADS_DIR, key.replace("photos/", ""));
  await fs.unlink(filePath).catch(() => {});
}
