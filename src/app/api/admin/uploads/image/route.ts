import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { validateUploadedFile } from "@/server/storage/file-validator";
import {
  optimizeImageToWebp,
  parseImageAspectRatio,
} from "@/server/storage/image-optimizer";
import { storageProvider } from "@/server/storage/local-storage";

const ALLOWED_MEDIA_PREFIXES = ["courses/", "lessons/images/"];

async function tryDeleteMediaUrl(url: string | null | undefined) {
  if (!url || !url.startsWith("/api/media/")) return;
  const relativePath = url.slice("/api/media/".length);
  if (
    relativePath.includes("..") ||
    !ALLOWED_MEDIA_PREFIXES.some((p) => relativePath.startsWith(p))
  ) {
    return;
  }
  await storageProvider.deleteFile(relativePath);
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const target = String(formData.get("target") || "lessons");
    const defaultAspect =
      target === "courses"
        ? "1:1"
        : target === "lessonCover"
        ? "16:9"
        : "original";
    const aspectRatio = parseImageAspectRatio(
      formData.get("aspectRatio"),
      defaultAspect
    );
    const previousUrl = String(formData.get("previousUrl") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes seleccionar una imagen." },
        { status: 400 }
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    await validateUploadedFile({
      filename: file.name,
      declaredMimeType: file.type,
      buffer: rawBuffer,
      imagesOnly: true,
    });

    // Optimize to WebP according to selected aspect ratio
    const optimizedBuffer = await optimizeImageToWebp(rawBuffer, aspectRatio);

    const folder = target === "courses" ? "courses" : "lessons/images";
    const stored = await storageProvider.saveFile({
      folder,
      extension: "webp",
      buffer: optimizedBuffer,
    });

    // If replacing an existing uploaded image, delete the old one from disk
    if (previousUrl) {
      await tryDeleteMediaUrl(previousUrl);
    }

    return NextResponse.json(
      {
        url: `/api/media/${stored.storagePath}`,
        storagePath: stored.storagePath,
        format: "webp",
        fileSize: optimizedBuffer.length,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al subir la imagen.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) {
      return NextResponse.json(
        { error: "URL de imagen requerida." },
        { status: 400 }
      );
    }

    await tryDeleteMediaUrl(url);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/uploads/image:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la imagen." },
      { status: 500 }
    );
  }
}
