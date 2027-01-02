// Vercel rejects requests over about 4.5 MB, so all the photos in one request
// together must stay under this.
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;
// Photos this small are sent as they are.
const SMALL_ENOUGH_BYTES = 500 * 1024;
export const MAX_PHOTOS = 10; // must match upload.array("photos", 10) on the backend

// Tried in order until the photo fits.
const ATTEMPTS = [
  { maxSide: 1600, quality: 0.8 },
  { maxSide: 1600, quality: 0.6 },
  { maxSide: 1200, quality: 0.6 },
  { maxSide: 800, quality: 0.6 },
];

async function encode(image: ImageBitmap, maxSide: number, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency; without this, clear areas turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

async function shrink(file: File, maxBytes: number): Promise<File> {
  if (file.size <= Math.min(maxBytes, SMALL_ENOUGH_BYTES)) return file;

  let image: ImageBitmap | null = null;
  try {
    image = await createImageBitmap(file);
    for (const { maxSide, quality } of ATTEMPTS) {
      const blob = await encode(image, maxSide, quality);
      if (blob && blob.size <= maxBytes && blob.size < file.size) {
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
      }
    }
  } catch {
    // The browser cannot read this format (HEIC, for example).
  } finally {
    image?.close();
  }

  if (file.size <= maxBytes) return file;
  throw new Error(`"${file.name}" is too large to upload. Try a smaller photo, or save it as JPG.`);
}

/** Shrinks photos so that together they fit in one request. Throws a message to show if they cannot. */
export async function preparePhotos(files: File[]): Promise<File[]> {
  if (files.length > MAX_PHOTOS) throw new Error(`Add up to ${MAX_PHOTOS} photos at a time`);
  return Promise.all(files.map((file) => shrink(file, MAX_TOTAL_BYTES / files.length)));
}
