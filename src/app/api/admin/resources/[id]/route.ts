import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import {
  resourceUpdateSchema,
  resourceUsageGuidesSchema,
} from "@/lib/validations/schemas";
import { parseImageAspectRatio } from "@/server/storage/image-optimizer";
import { storageProvider } from "@/server/storage/local-storage";
import { processAndSaveResourceFile } from "@/server/storage/resource-file-helper";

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
      include: {
        attachments: {
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
      },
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
      const removeAttachmentIdsRaw = formData.get("removeAttachmentIds");
      const rawFiles = [
        ...formData.getAll("files"),
        ...formData.getAll("file"),
      ].filter((f): f is File => f instanceof File && f.size > 0);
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

      let removeAttachmentIds: string[] = [];
      if (
        typeof removeAttachmentIdsRaw === "string" &&
        removeAttachmentIdsRaw.trim()
      ) {
        const parsedIds = JSON.parse(removeAttachmentIdsRaw);
        if (Array.isArray(parsedIds)) {
          removeAttachmentIds = parsedIds.filter(
            (x): x is string => typeof x === "string"
          );
        }
      }

      if (removeAttachmentIds.length > 0) {
        const toDelete = existing.attachments.filter((a) =>
          removeAttachmentIds.includes(a.id)
        );
        await Promise.all(
          toDelete.map((a) => storageProvider.deleteFile(a.storagePath))
        );
        await prisma.resourceAttachment.deleteMany({
          where: { id: { in: removeAttachmentIds }, resourceId: id },
        });
      }

      const aspectRatio = parseImageAspectRatio(
        formData.get("aspectRatio"),
        "original"
      );
      const savedNewFiles =
        rawFiles.length > 0
          ? await Promise.all(
              rawFiles.map((f) => processAndSaveResourceFile(f, aspectRatio))
            )
          : [];

      const remainingAttachments = existing.attachments.filter(
        (a) => !removeAttachmentIds.includes(a.id)
      );
      const nextPosBase = remainingAttachments.length;

      if (savedNewFiles.length > 0) {
        await prisma.resourceAttachment.createMany({
          data: savedNewFiles.map((sf, idx) => ({
            resourceId: id,
            originalFilename: sf.originalFilename,
            storedFilename: sf.storedFilename,
            storagePath: sf.storagePath,
            mimeType: sf.mimeType,
            fileSize: sf.fileSize,
            extension: sf.extension,
            position: nextPosBase + idx,
          })),
        });
      }

      let clearPrimaryData: Record<string, unknown> = {};
      let primarySize = existing.storagePath ? existing.fileSize : 0;
      let hasPrimary = Boolean(existing.storagePath);

      if (removeFile && existing.storagePath) {
        await storageProvider.deleteFile(existing.storagePath);
        clearPrimaryData = {
          originalFilename: null,
          storedFilename: null,
          storagePath: null,
          mimeType: null,
        };
        primarySize = 0;
        hasPrimary = false;
      }

      const totalFilesCount =
        (hasPrimary ? 1 : 0) +
        remainingAttachments.length +
        savedNewFiles.length;
      const attachmentsSize =
        remainingAttachments.reduce((s, a) => s + a.fileSize, 0) +
        savedNewFiles.reduce((s, a) => s + a.fileSize, 0);
      const totalSize = primarySize + attachmentsSize;

      const nextExt =
        totalFilesCount > 1
          ? "multi"
          : totalFilesCount === 1
          ? hasPrimary
            ? existing.extension
            : remainingAttachments[0]?.extension || savedNewFiles[0]?.extension || "guide"
          : typeof externalUrlRaw === "string" && externalUrlRaw.trim()
          ? "link"
          : existing.externalUrl
          ? "link"
          : "guide";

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
          fileSize: totalSize,
          extension: nextExt,
          ...clearPrimaryData,
        },
        include: {
          attachments: {
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          },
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
    if (parsed.data.removeFile && existing.storagePath) {
      await storageProvider.deleteFile(existing.storagePath);
      const attachmentsSize = existing.attachments.reduce(
        (s, a) => s + a.fileSize,
        0
      );
      const nextExt =
        existing.attachments.length > 1
          ? "multi"
          : existing.attachments.length === 1
          ? existing.attachments[0].extension
          : parsed.data.externalUrl || existing.externalUrl
          ? "link"
          : "guide";
      Object.assign(fileClearData, {
        originalFilename: null,
        storedFilename: null,
        storagePath: null,
        mimeType: null,
        fileSize: attachmentsSize,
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
      include: {
        attachments: {
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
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
      include: { attachments: true },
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
    if (existing.attachments.length > 0) {
      await Promise.all(
        existing.attachments.map((a) => storageProvider.deleteFile(a.storagePath))
      );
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
