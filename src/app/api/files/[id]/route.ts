import { PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storageProvider } from "@/server/storage/local-storage";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || !/^[a-z0-9_-]{8,40}$/i.test(id)) {
      return NextResponse.json(
        { error: "Identificador de archivo inválido." },
        { status: 400 }
      );
    }

    const resource = await prisma.resource.findFirst({
      where: { id, deletedAt: null },
      include: {
        level: {
          select: {
            status: true,
            deletedAt: true,
            course: {
              select: {
                status: true,
                deletedAt: true,
              },
            },
          },
        },
        tool: {
          select: {
            status: true,
            deletedAt: true,
          },
        },
        lesson: {
          select: {
            status: true,
            deletedAt: true,
            topic: {
              select: {
                status: true,
                deletedAt: true,
                level: {
                  select: {
                    status: true,
                    deletedAt: true,
                    course: {
                      select: {
                        status: true,
                        deletedAt: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!resource) {
      return NextResponse.json(
        { error: "Archivo no encontrado." },
        { status: 404 }
      );
    }

    const admin = await getSessionAdmin();
    const isPublishedLevelChain =
      resource.level &&
      resource.level.deletedAt === null &&
      resource.level.status === PublishStatus.PUBLISHED &&
      resource.level.course.deletedAt === null &&
      resource.level.course.status === PublishStatus.PUBLISHED;

    const isPublishedLessonChain =
      resource.lesson &&
      resource.lesson.deletedAt === null &&
      resource.lesson.status === PublishStatus.PUBLISHED &&
      resource.lesson.topic.deletedAt === null &&
      resource.lesson.topic.status === PublishStatus.PUBLISHED &&
      resource.lesson.topic.level.deletedAt === null &&
      resource.lesson.topic.level.status === PublishStatus.PUBLISHED &&
      resource.lesson.topic.level.course.deletedAt === null &&
      resource.lesson.topic.level.course.status === PublishStatus.PUBLISHED;

    const isGeneralResource =
      resource.levelId === null &&
      resource.lessonId === null &&
      resource.toolId === null;

    const isPublishedTool =
      resource.tool &&
      resource.tool.deletedAt === null &&
      resource.tool.status === PublishStatus.PUBLISHED;

    if (
      !admin &&
      !isGeneralResource &&
      !isPublishedTool &&
      !isPublishedLevelChain &&
      !isPublishedLessonChain
    ) {
      return NextResponse.json(
        { error: "No tienes acceso a este recurso." },
        { status: 403 }
      );
    }

    const attachmentId = request.nextUrl.searchParams.get("attachmentId")?.trim();
    let targetPath = resource.storagePath;
    let targetMime = resource.mimeType || "application/octet-stream";
    let targetFilename = resource.originalFilename || "archivo";

    if (attachmentId) {
      const attachment = await prisma.resourceAttachment.findFirst({
        where: { id: attachmentId, resourceId: resource.id },
      });
      if (!attachment) {
        return NextResponse.json(
          { error: "Archivo adjunto no encontrado." },
          { status: 404 }
        );
      }
      targetPath = attachment.storagePath;
      targetMime = attachment.mimeType;
      targetFilename = attachment.originalFilename;
    } else if (resource.externalUrl && !resource.storagePath) {
      return NextResponse.redirect(resource.externalUrl);
    }

    if (!targetPath) {
      return NextResponse.json(
        { error: "Archivo no disponible." },
        { status: 404 }
      );
    }

    const buffer = await storageProvider.readFile(targetPath);
    const mimeType = targetMime;
    const originalFilename = targetFilename;
    const inline = request.nextUrl.searchParams.get("inline") === "1";
    const dispositionType =
      inline && mimeType.startsWith("image/") ? "inline" : "attachment";

    const encodedName = encodeURIComponent(originalFilename);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(buffer.length),
        "Content-Disposition": `${dispositionType}; filename="${originalFilename.replace(
          /"/g,
          ""
        )}"; filename*=UTF-8''${encodedName}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Error en GET /api/files/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo descargar el archivo." },
      { status: 500 }
    );
  }
}
