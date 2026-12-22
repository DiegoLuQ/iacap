import { validateUploadedFile } from "@/server/storage/file-validator";
import {
  optimizeImageToWebp,
  type ImageAspectRatio,
} from "@/server/storage/image-optimizer";
import {
  storageProvider,
  type StorageFolder,
} from "@/server/storage/local-storage";

export interface SavedResourceFile {
  originalFilename: string;
  storedFilename: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  extension: string;
}

const FOLDER_BY_CATEGORY: Record<"pdf" | "images" | "documents", StorageFolder> =
  {
    pdf: "resources/pdf",
    images: "resources/images",
    documents: "resources/documents",
  };

/**
 * Validates a resource file, optimizes images to WebP, and writes it to storage.
 */
export async function processAndSaveResourceFile(
  file: File,
  aspectRatio: ImageAspectRatio = "original"
): Promise<SavedResourceFile> {
  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const validated = await validateUploadedFile({
    filename: file.name,
    declaredMimeType: file.type,
    buffer: rawBuffer,
  });

  let finalBuffer: Buffer = rawBuffer;
  let finalExtension = validated.extension;
  let finalMimeType = validated.mimeType;
  let finalFileSize = validated.fileSize;

  if (validated.category === "images") {
    finalBuffer = await optimizeImageToWebp(rawBuffer, aspectRatio);
    finalExtension = "webp";
    finalMimeType = "image/webp";
    finalFileSize = finalBuffer.length;
  }

  const stored = await storageProvider.saveFile({
    folder: FOLDER_BY_CATEGORY[validated.category],
    extension: finalExtension,
    buffer: finalBuffer,
  });

  return {
    originalFilename: validated.safeOriginalName,
    storedFilename: stored.storedFilename,
    storagePath: stored.storagePath,
    mimeType: finalMimeType,
    fileSize: finalFileSize,
    extension: finalExtension,
  };
}
