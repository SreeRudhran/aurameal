"use client";

export interface CompressedImage {
  base64: string; // raw base64, no "data:" prefix — what the API expects
  mimeType: string;
  dataUrl: string; // for local <img> preview and local storage
}

/**
 * Downscale + re-encode an image file entirely in the browser before it
 * ever leaves the device. This keeps the Gemini request small (faster
 * analysis, well under the API's size limit) and keeps locally-stored
 * meal photos lightweight.
 */
export function compressImage(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("That doesn't look like an image file."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("That doesn't look like a valid image."));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Image processing isn't supported in this browser."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const base64 = dataUrl.split(",")[1] ?? "";
        if (!base64) {
          reject(new Error("Couldn't process that image. Please try another."));
          return;
        }
        resolve({ base64, mimeType: "image/jpeg", dataUrl });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
