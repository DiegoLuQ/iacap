import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export type StorageFolder =
  | "courses"
  | "lessons/images"
  | "tools/videos"
  | "resources/pdf"
  | "resources/images"
  | "resources/documents";

export interface StoredFileMeta {
  storedFilename: string;
  storagePath: string; // relative path inside STORAGE_PATH
}

export interface StorageProvider {
  saveFile(params: {
    folder: StorageFolder;
    extension: string;
    buffer: Buffer;
  }): Promise<StoredFileMeta>;
  readFile(relativeStoragePath: string): Promise<Buffer>;
  deleteFile(relativeStoragePath: string): Promise<void>;
  exists(relativeStoragePath: string): Promise<boolean>;
}

export function getStorageRoot(): string {
  const configured = process.env.STORAGE_PATH?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.resolve(process.cwd(), "storage", "uploads");
}

export function resolveSafeStoragePath(relativeStoragePath: string): string {
  const root = getStorageRoot();
  const normalized = relativeStoragePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const resolved = path.resolve(root, normalized);

  // Prevent path traversal outside STORAGE_PATH
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error("Ruta de almacenamiento inválida (protección path traversal).");
  }

  return resolved;
}

class LocalStorageProvider implements StorageProvider {
  async saveFile(params: {
    folder: StorageFolder;
    extension: string;
    buffer: Buffer;
  }): Promise<StoredFileMeta> {
    const { folder, extension, buffer } = params;
    const uuid = crypto.randomUUID();
    const safeExt = extension.replace(/[^a-z0-9]/gi, "").toLowerCase();
    const storedFilename = `${uuid}.${safeExt}`;
    const relativePath = `${folder}/${storedFilename}`;
    const absolutePath = resolveSafeStoragePath(relativePath);

    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, buffer);

    return {
      storedFilename,
      storagePath: relativePath,
    };
  }

  async readFile(relativeStoragePath: string): Promise<Buffer> {
    const absolutePath = resolveSafeStoragePath(relativeStoragePath);
    return fs.readFile(absolutePath);
  }

  async deleteFile(relativeStoragePath: string): Promise<void> {
    const absolutePath = resolveSafeStoragePath(relativeStoragePath);
    try {
      await fs.unlink(absolutePath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        throw err;
      }
    }
  }

  async exists(relativeStoragePath: string): Promise<boolean> {
    const absolutePath = resolveSafeStoragePath(relativeStoragePath);
    try {
      await fs.access(absolutePath);
      return true;
    } catch {
      return false;
    }
  }
}

export const storageProvider: StorageProvider = new LocalStorageProvider();
