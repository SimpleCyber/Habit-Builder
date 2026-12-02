/**
 * Compresses an image file client-side before upload.
 * Uses ObjectURL (avoids reading multi-MB files into Base64), caps both width
 * and height, and encodes as WebP (with JPEG fallback) for ~30-40% smaller payloads.
 */
export const compressImage = (
  file: File,
  maxDimension = 960,
  quality = 0.72,
): Promise<string> => {
  return new Promise((resolve, reject) => {
    // Preserve animated GIFs as-is
    if (file.type === "image/gif") {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = () => reject(new Error("Failed to read GIF file"));
      reader.readAsDataURL(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer WebP for significantly smaller uploads; fall back to JPEG
        const webpDataUrl = canvas.toDataURL("image/webp", quality);
        if (webpDataUrl.startsWith("data:image/webp")) {
          resolve(webpDataUrl);
        } else {
          resolve(canvas.toDataURL("image/jpeg", Math.max(0.6, quality - 0.04)));
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image"));
    };
    img.src = objectUrl;
  });
};
