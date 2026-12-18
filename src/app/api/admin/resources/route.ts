import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import {
  resourceLinkSchema,
  resourceUsageGuidesSchema,
} from "@/lib/validations/schemas";
import { validateUploadedFile } from "@/server/storage/file-validator";
import {
  optimizeImageToWebp,
  parseImageAspectRatio,
} from "@/server/storage/image-optimizer";
import { storageProvider, type StorageFolder } from "@/server/storage/local-storage";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const ext = request.nextUrl.searchParams.get("ext")?.trim().toLowerCase() || "";
  const levelId = request.nextUrl.searchParams.get("levelId") || "";
  const lessonId = request.nextUrl.searchParams.get("lessonId") || "";
  const toolId = request.nextUrl.searchParams.get("toolId") || "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 24)));

  const where = {
    deletedAt: null,
    ...(q ? { title: { contains: q } } : {}),
    ...(ext ? { extension: ext } : {}),
    ...(levelId ? { levelId } : {}),
    ...(lessonId ? { lessonId } : {}),
    ...(toolId ? { toolId } : {}),
  };

  const [resources, total] = await Promise.all([
    prisma.resource.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        level: {
          select: {
            id: true,
            title: true,
            course: { select: { id: true, title: true } },
          },
        },
        tool: {
          select: {
            id: true,
            name: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
            topic: {
              select: {
                title: true,
                level: {
                  select: {
                    title: true,
                    course: { select: { title: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.resource.count({ where }),
  ]);

  return NextResponse.json({
    resources,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json();
      const parsed = resourceLinkSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Datos inválidos para el enlace.",
            details: parsed.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const levelId = parsed.data.levelId?.trim() || null;
      const lessonId = parsed.data.lessonId?.trim() || null;
      const toolId = parsed.data.toolId?.trim() || null;
      const category = parsed.data.category?.trim() || null;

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
            { error: "La lección asociada no existe." },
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

      const resource = await prisma.resource.create({
        data: {
          levelId,
          lessonId,
          toolId,
          category,
          title: parsed.data.title,
          description: parsed.data.description || null,
          externalUrl: parsed.data.externalUrl,
          extension: "link",
          fileSize: 0,
          usageGuide: parsed.data.usageGuide
            ? (parsed.data.usageGuide as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });

      return NextResponse.json({ resource }, { status: 201 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim() || null;
    const levelIdRaw = String(formData.get("levelId") || "").trim();
    const levelId = levelIdRaw || null;
    const lessonIdRaw = String(formData.get("lessonId") || "").trim();
    const lessonId = lessonIdRaw || null;
    const toolIdRaw = String(formData.get("toolId") || "").trim();
    const toolId = toolIdRaw || null;
    const categoryRaw = String(formData.get("category") || "").trim();
    const category = categoryRaw || null;
    const usageGuideRaw = formData.get("usageGuide");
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

    if (!title && !(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes ingresar un título o adjuntar un archivo." },
        { status: 400 }
      );
    }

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
          { error: "La lección asociada no existe." },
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

    if (!(file instanceof File) || file.size === 0) {
      const resource = await prisma.resource.create({
        data: {
          levelId,
          lessonId,
          toolId,
          category,
          title,
          description,
          extension: "guide",
          fileSize: 0,
          usageGuide: parsedUsageGuide,
        },
      });
      return NextResponse.json({ resource }, { status: 201 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const rawBuffer = Buffer.from(arrayBuffer);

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

    const resource = await prisma.resource.create({
      data: {
        levelId,
        lessonId,
        toolId,
        category,
        title: title || validated.safeOriginalName,
        description,
        originalFilename: validated.safeOriginalName,
        storedFilename: stored.storedFilename,
        storagePath: stored.storagePath,
        mimeType: finalMimeType,
        fileSize: finalFileSize,
        extension: finalExtension,
        usageGuide: parsedUsageGuide,
      },
    });

    return NextResponse.json({ resource }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al subir el archivo.";
    console.error("Error en POST /api/admin/resources:", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
