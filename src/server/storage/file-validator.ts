import { fileTypeFromBuffer } from "file-type";
import path from "path";

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export type ResourceCategory = "pdf" | "images" | "documents";

export interface AllowedFileRule {
  extensions: string[];
  mimeTypes: string[];
  category: ResourceCategory;
  detectedMimes?: string[];
}

export const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "docx",
  "xlsx",
  "pptx",
  "txt",
]);

const EXTENSION_RULES: Record<string, AllowedFileRule> = {
  pdf: {
    extensions: ["pdf"],
    mimeTypes: ["application/pdf"],
    category: "pdf",
    detectedMimes: ["application/pdf"],
  },
  jpg: {
    extensions: ["jpg", "jpeg"],
    mimeTypes: ["image/jpeg", "image/jpg"],
    category: "images",
    detectedMimes: ["image/jpeg"],
  },
  jpeg: {
    extensions: ["jpg", "jpeg"],
    mimeTypes: ["image/jpeg", "image/jpg"],
    category: "images",
    detectedMimes: ["image/jpeg"],
  },
  png: {
    extensions: ["png"],
    mimeTypes: ["image/png"],
    category: "images",
    detectedMimes: ["image/png"],
  },
  webp: {
    extensions: ["webp"],
    mimeTypes: ["image/webp"],
    category: "images",
    detectedMimes: ["image/webp"],
  },
  docx: {
    extensions: ["docx"],
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    category: "documents",
    detectedMimes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
    ],
  },
  xlsx: {
    extensions: ["xlsx"],
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    category: "documents",
    detectedMimes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/zip",
    ],
  },
  pptx: {
    extensions: ["pptx"],
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    category: "documents",
    detectedMimes: [
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/zip",
    ],
  },
  txt: {
    extensions: ["txt"],
    mimeTypes: ["text/plain"],
    category: "documents",
  },
};

export interface ValidatedFileResult {
  extension: string;
  mimeType: string;
  category: ResourceCategory;
  fileSize: number;
  safeOriginalName: string;
}

export function sanitizeOriginalFilename(filename: string): string {
  const base = path.basename(filename).replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g, "_");
  return base.slice(0, 200) || "archivo";
}

export async function validateUploadedFile(params: {
  filename: string;
  declaredMimeType: string;
  buffer: Buffer;
  imagesOnly?: boolean;
}): Promise<ValidatedFileResult> {
  const { filename, declaredMimeType, buffer, imagesOnly = false } = params;

  if (!buffer || buffer.length === 0) {
    throw new Error("El archivo está vacío.");
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error("El archivo supera el límite máximo permitido de 20 MB.");
  }

  const ext = path.extname(filename).replace(".", "").toLowerCase();
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Extensión no permitida (.${ext || "desconocida"}). Formatos válidos: PDF, JPG, JPEG, PNG, WEBP, DOCX, XLSX, PPTX, TXT.`
    );
  }

  const rule = EXTENSION_RULES[ext];
  if (imagesOnly && rule.category !== "images") {
    throw new Error("Solo se permiten imágenes (JPG, JPEG, PNG, WEBP).");
  }

  const normalizedMime = declaredMimeType.split(";")[0]?.trim().toLowerCase() || "";
  if (
    normalizedMime &&
    normalizedMime !== "application/octet-stream" &&
    !rule.mimeTypes.includes(normalizedMime)
  ) {
    throw new Error(
      `El tipo MIME declarado (${normalizedMime}) no corresponde a la extensión .${ext}.`
    );
  }

  // Real magic-byte inspection
  if (ext === "txt") {
    // Reject binary files disguised as .txt (check for null bytes)
    if (buffer.subarray(0, 4096).includes(0)) {
      throw new Error("El archivo .txt contiene datos binarios no válidos.");
    }
    return {
      extension: ext,
      mimeType: "text/plain; charset=utf-8",
      category: rule.category,
      fileSize: buffer.length,
      safeOriginalName: sanitizeOriginalFilename(filename),
    };
  }

  let detected;
  try {
    detected = await fileTypeFromBuffer(buffer);
  } catch {
    throw new Error(
      "No se pudo verificar la firma real del archivo. El archivo podría estar dañado o no ser válido."
    );
  }
  if (!detected) {
    throw new Error(
      "No se pudo verificar la firma real del archivo. El archivo podría estar dañado o no ser válido."
    );
  }

  const VALID_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

  if (rule.category === "images") {
    if (!VALID_IMAGE_MIMES.has(detected.mime)) {
      throw new Error(
        `El contenido real del archivo (${detected.mime}) no es una imagen válida (JPG, PNG o WEBP).`
      );
    }
  } else if (rule.detectedMimes && !rule.detectedMimes.includes(detected.mime)) {
    throw new Error(
      `El contenido real del archivo (${detected.mime}) no coincide con la extensión .${ext}.`
    );
  }

  return {
    extension: ext,
    mimeType: rule.mimeTypes[0],
    category: rule.category,
    fileSize: buffer.length,
    safeOriginalName: sanitizeOriginalFilename(filename),
  };
}
