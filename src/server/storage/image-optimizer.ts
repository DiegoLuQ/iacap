import sharp from "sharp";

export type ImageAspectRatio = "original" | "1:1" | "9:16" | "16:9";

export function parseImageAspectRatio(
  value: unknown,
  fallback: ImageAspectRatio = "original"
): ImageAspectRatio {
  if (
    value === "original" ||
    value === "1:1" ||
    value === "9:16" ||
    value === "16:9"
  ) {
    return value;
  }
  return fallback;
}

/**
 * Optimizes an image buffer to WebP using the requested aspect ratio.
 */
export async function optimizeImageToWebp(
  rawBuffer: Buffer,
  aspectRatio: ImageAspectRatio = "original"
): Promise<Buffer> {
  const pipeline = sharp(rawBuffer).rotate();

  switch (aspectRatio) {
    case "1:1":
      return pipeline
        .resize(1080, 1080, { fit: "cover", position: "attention" })
        .webp({ quality: 84, effort: 5 })
        .toBuffer();
    case "9:16":
      return pipeline
        .resize(720, 1280, { fit: "cover", position: "attention" })
        .webp({ quality: 82, effort: 5 })
        .toBuffer();
    case "16:9":
      return pipeline
        .resize(1280, 720, { fit: "cover", position: "attention" })
        .webp({ quality: 82, effort: 5 })
        .toBuffer();
    case "original":
    default:
      return pipeline
        .resize({
          width: 1600,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82, effort: 5 })
        .toBuffer();
  }
}
