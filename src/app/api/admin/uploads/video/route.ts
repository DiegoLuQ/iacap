import { execFile } from "child_process";
import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { promisify } from "util";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { storageProvider } from "@/server/storage/local-storage";

const execFileAsync = promisify(execFile);

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED_EXTS = new Set([".mp4", ".webm", ".mov", ".m4v"]);

function detectVideoFormat(buffer: Buffer): "mp4" | "webm" | null {
  if (buffer.length < 12) return null;
  // MP4 / MOV / M4V ISO Base Media File Format: "ftyp" at offset 4
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    return "mp4";
  }
  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return "webm";
  }
  return null;
}

async function tryDeleteToolVideoUrl(url: string | null | undefined) {
  if (!url || !url.startsWith("/api/media/")) return;
  const relativePath = url.slice("/api/media/".length);
  if (!relativePath.startsWith("tools/videos/") || relativePath.includes("..")) {
    return;
  }
  await storageProvider.deleteFile(relativePath);
}

async function optimizeVideoWithFfmpeg(
  inputBuffer: Buffer,
  inputExt: string
): Promise<{ buffer: Buffer; extension: "mp4" | "webm"; optimized: boolean } | null> {
  const tmpId = crypto.randomUUID();
  const tmpInput = path.join(os.tmpdir(), `aicap-in-${tmpId}${inputExt}`);
  const tmpOutput = path.join(os.tmpdir(), `aicap-out-${tmpId}.mp4`);

  try {
    await fs.writeFile(tmpInput, inputBuffer);
    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-i",
        tmpInput,
        "-vf",
        "scale='min(1280,iw)':-2",
        "-c:v",
        "libx264",
        "-crf",
        "26",
        "-preset",
        "fast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        tmpOutput,
      ],
      { timeout: 120_000, windowsHide: true }
    );

    const outBuffer = await fs.readFile(tmpOutput);
    if (outBuffer.length > 0) {
      return { buffer: outBuffer, extension: "mp4", optimized: true };
    }
    return null;
  } catch (err) {
    console.warn("ffmpeg no disponible o falló al optimizar video; se usará el original:", err);
    return null;
  } finally {
    await fs.unlink(tmpInput).catch(() => {});
    await fs.unlink(tmpOutput).catch(() => {});
  }
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const previousUrl = formData.get("previousUrl");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes adjuntar un archivo de video." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: "El video debe pesar entre 1 byte y 100 MB." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { error: "Formato no permitido. Usa MP4, WebM, MOV o M4V." },
        { status: 400 }
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const detected = detectVideoFormat(rawBuffer);
    if (!detected) {
      return NextResponse.json(
        { error: "El contenido del archivo no corresponde a un video MP4/MOV/WebM válido." },
        { status: 400 }
      );
    }

    const optimizedResult = await optimizeVideoWithFfmpeg(rawBuffer, ext);
    const finalBuffer = optimizedResult ? optimizedResult.buffer : rawBuffer;
    const finalExt = optimizedResult ? optimizedResult.extension : detected;

    const stored = await storageProvider.saveFile({
      folder: "tools/videos",
      extension: finalExt,
      buffer: finalBuffer,
    });

    if (typeof previousUrl === "string" && previousUrl.trim()) {
      await tryDeleteToolVideoUrl(previousUrl.trim());
    }

    return NextResponse.json({
      url: `/api/media/${stored.storagePath}`,
      sizeBytes: finalBuffer.length,
      originalSizeBytes: rawBuffer.length,
      optimized: Boolean(optimizedResult),
    });
  } catch (error) {
    console.error("Error en POST /api/admin/uploads/video:", error);
    return NextResponse.json(
      { error: "No se pudo procesar o subir el video." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
    const url = typeof body?.url === "string" ? body.url.trim() : "";

    if (!url) {
      return NextResponse.json(
        { error: "Debes indicar la URL del video a eliminar." },
        { status: 400 }
      );
    }

    await tryDeleteToolVideoUrl(url);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/uploads/video:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el video." },
      { status: 500 }
    );
  }
}
