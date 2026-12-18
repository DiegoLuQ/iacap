import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { storageProvider } from "@/server/storage/local-storage";

const ALLOWED_MEDIA_PREFIXES = ["courses/", "lessons/images/", "tools/videos/"];
const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    const relativePath = segments.join("/");

    if (
      !ALLOWED_MEDIA_PREFIXES.some((prefix) => relativePath.startsWith(prefix))
    ) {
      return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
    }

    if (relativePath.includes("..")) {
      return NextResponse.json({ error: "Ruta inválida." }, { status: 400 });
    }

    const ext = path.extname(relativePath).toLowerCase();
    const mimeType = MIME_BY_EXT[ext];
    if (!mimeType) {
      return NextResponse.json(
        { error: "Formato multimedia no permitido." },
        { status: 400 }
      );
    }

    const buffer = await storageProvider.readFile(relativePath);
    const totalLength = buffer.length;
    const rangeHeader = request.headers.get("range");

    if (rangeHeader && mimeType.startsWith("video/")) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), totalLength - 1) : totalLength - 1;
        if (start >= totalLength || start > end) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${totalLength}` },
          });
        }
        const chunk = buffer.subarray(start, end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            "Content-Type": mimeType,
            "Content-Length": String(chunk.length),
            "Content-Range": `bytes ${start}-${end}/${totalLength}`,
            "Accept-Ranges": "bytes",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(totalLength),
        ...(mimeType.startsWith("video/") ? { "Accept-Ranges": "bytes" } : {}),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Archivo multimedia no encontrado." },
      { status: 404 }
    );
  }
}
