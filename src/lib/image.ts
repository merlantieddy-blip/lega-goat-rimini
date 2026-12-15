const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.82;

/**
 * Resizes and compresses a deck list photo client-side before uploading.
 */
export async function compressDeckImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Seleziona un file immagine valido (JPG, PNG, WebP).");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height)
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Impossibile elaborare l'immagine.");
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  } finally {
    bitmap.close();
  }
}
