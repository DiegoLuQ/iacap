import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import {
  resourceUpdateSchema,
  resourceUsageGuidesSchema,
} from "@/lib/validations/schemas";
import { validateUploadedFile } from "@/server/storage/file-validator";
import {
  optimizeImageToWebp,
  parseImageAspectRatio,
} from "@/server/storage/image-optimizer";
import { storageProvider, type StorageFolder } from "@/server/storage/local-storage";

async function validateAssociations(
  levelId: string | null,
  lessonId: string | null,
  toolId: string | null
): Promise<NextResponse | null> {
  if (levelId) {
    const levelExists = await prisma.level.findFirst({
      where: { id: levelId, deletedAt: null },
      select: { id: true },
    });
    if (!levelExists) {
      return NextResponse.json(
        { error: "El nivel seleccionado no existe." },
        { status: 404 }
      );
    }
  }
  if (lessonId) {
    const lessonExists = await prisma.lesson.findFirst({
      where: { id: lessonId, deletedAt: null },
      select: { id: true },
    });
    if (!lessonExists) {
      return NextResponse.json(
        { error: "La lección seleccionada no existe." },
        { status: 404 }
      );
    }
  }
  if (toolId) {
    const toolExists = await prisma.tool.findFirst({
      where: { id: toolId, deletedAt: null },
      select: { id: true },
    });
    if (!toolExists) {
      return NextResponse.json(
        { error: "La herramienta seleccionada no existe." },
        { status: 404 }
      );
    }
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const existing = await prisma.resource.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Recurso no encontrado." },
        { status: 404 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const title = String(formData.get("title") || "").trim();
      const description =
        String(formData.get("description") || "").trim() || null;
      const levelId = String(formData.get("levelId") || "").trim() || null;
      const lessonId = String(formData.get("lessonId") || "").trim() || null;
      const toolId = String(formData.get("toolId") || "").trim() || null;
      const category = String(formData.get("category") || "").trim() || null;
      const externalUrlRaw = formData.get("externalUrl");
      const removeFile = String(formData.get("removeFile") || "") === "true";
      const file = formData.get("file");
      const usageGuideRaw = formData.get("usageGuide");

      if (title.length < 2) {
        return NextResponse.json(
          { error: "El título debe tener al menos 2 caracteres." },
          { status: 400 }
        );
      }

      const assocErr = await validateAssociations(levelId, lessonId, toolId);
      if (assocErr) return assocErr;

      let parsedUsageGuide: Prisma.InputJsonValue | typeof Prisma.JsonNull =
        Prisma.JsonNull;
      if (typeof usageGuideRaw === "string" && usageGuideRaw.trim()) {
        const jsonGuide = JSON.parse(usageGuideRaw);
        const validGuide = resourceUsageGuidesSchema.safeParse(jsonGuide);
        if (!validGuide.success) {
          const firstIssue = validGuide.error.issues[0];
          return NextResponse.json(
            {
              error: firstIssue
                ? `Ejemplo de uso inválido: ${firstIssue.message}`
                : "Formato inválido en el ejemplo de uso.",
            },
            { status: 400 }
          );
        }
        parsedUsageGuide = validGuide.data as Prisma.InputJsonValue;
      }

      const fileUpdateData: Record<string, unknown> = {};

      if (file instanceof File && file.size > 0) {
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
          const aspectRatio = parseImageAspectRatio(
            formData.get("aspectRatio"),
            "original"
          );
          finalBuffer = await optimizeImageToWebp(rawBuffer, aspectRatio);
          finalExtension = "webp";
          finalMimeType = "image/webp";
          finalFileSize = finalBuffer.length;
        }

        const folderMap: Record<typeof validated.category, StorageFolder> = {
          pdf: "resources/pdf",
          images: "resources/images",
          documents: "resources/documents",
        };

        const stored = await storageProvider.saveFile({
          folder: folderMap[validated.category],
          extension: finalExtension,
          buffer: finalBuffer,
        });

        if (existing.storagePath) {
          await storageProvider.deleteFile(existing.storagePath);
        }

        Object.assign(fileUpdateData, {
          originalFilename: validated.safeOriginalName,
          storedFilename: stored.storedFilename,
          storagePath: stored.storagePath,
          mimeType: finalMimeType,
          fileSize: finalFileSize,
          extension: finalExtension,
        });
      } else if (removeFile) {
        if (existing.storagePath) {
          await storageProvider.deleteFile(existing.storagePath);
        }
        const nextExt =
          typeof externalUrlRaw === "string" && externalUrlRaw.trim()
            ? "link"
            : existing.externalUrl
            ? "link"
            : "guide";
        Object.assign(fileUpdateData, {
          originalFilename: null,
          storedFilename: null,
          storagePath: null,
          mimeType: null,
          fileSize: 0,
          extension: nextExt,
        });
      }

      const resource = await prisma.resource.update({
        where: { id },
        data: {
          title,
          description,
          category,
          ...(typeof externalUrlRaw === "string"
            ? { externalUrl: externalUrlRaw.trim() || null }
            : {}),
          usageGuide: parsedUsageGuide,
          levelId,
          lessonId,
          toolId,
          ...fileUpdateData,
        },
      });

      return NextResponse.json({ resource });
    }

    const body = await request.json();
    const parsed = resourceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue ? firstIssue.message : "Datos inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const levelId = parsed.data.levelId?.trim() || null;
    const lessonId = parsed.data.lessonId?.trim() || null;
    const toolId = parsed.data.toolId?.trim() || null;

    const assocErr = await validateAssociations(levelId, lessonId, toolId);
    if (assocErr) return assocErr;

    const fileClearData: Record<string, unknown> = {};
    if (parsed.data.removeFile) {
      if (existing.storagePath) {
        await storageProvider.deleteFile(existing.storagePath);
      }
      const nextExt =
        parsed.data.externalUrl || existing.externalUrl ? "link" : "guide";
      Object.assign(fileClearData, {
        originalFilename: null,
        storedFilename: null,
        storagePath: null,
        mimeType: null,
        fileSize: 0,
        extension: nextExt,
      });
    }

    const resource = await prisma.resource.update({
      where: { id },
      data: {
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        category: parsed.data.category?.trim() || null,
        ...(parsed.data.externalUrl !== undefined
          ? { externalUrl: parsed.data.externalUrl || null }
          : {}),
        ...(parsed.data.usageGuide !== undefined
          ? {
              usageGuide: parsed.data.usageGuide
                ? (parsed.data.usageGuide as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            }
          : {}),
        levelId,
        lessonId,
        toolId,
        ...fileClearData,
      },
    });

    return NextResponse.json({ resource });
  } catch (error) {
    console.error("Error en PATCH /api/admin/resources/[id]:", error);
    const message =
      error instanceof Error ? error.message : "Error al actualizar el recurso.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const existing = await prisma.resource.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Recurso no encontrado." },
        { status: 404 }
      );
    }

    if (existing.storagePath) {
      await storageProvider.deleteFile(existing.storagePath);
    }
    await prisma.resource.update({
      where: { id },
      data: { deletedAt: new Date(), lessonId: null },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/resources/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar el recurso." },
      { status: 500 }
    );
  }
}
