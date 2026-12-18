import { describe, expect, it } from "vitest";
import {
  MAX_FILE_SIZE_BYTES,
  sanitizeOriginalFilename,
  validateUploadedFile,
} from "@/server/storage/file-validator";
import { resolveSafeStoragePath } from "@/server/storage/local-storage";

describe("Validación de archivos y protección de almacenamiento", () => {
  it("rechaza extensiones peligrosas como .exe o .html", async () => {
    await expect(
      validateUploadedFile({
        filename: "malware.exe",
        declaredMimeType: "application/octet-stream",
        buffer: Buffer.from("MZ\x90\x00"),
      })
    ).rejects.toThrow(/Extensión no permitida/);
  });

  it("rechaza archivos que superan 20 MB", async () => {
    const bigBuffer = Buffer.alloc(MAX_FILE_SIZE_BYTES + 1, 1);
    await expect(
      validateUploadedFile({
        filename: "grande.pdf",
        declaredMimeType: "application/pdf",
        buffer: bigBuffer,
      })
    ).rejects.toThrow(/20 MB/);
  });

  it("rechaza archivos con firma real distinta a la extensión declarada", async () => {
    // Valid PNG signature + IHDR chunk disguised as .pdf
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
    ]);
    await expect(
      validateUploadedFile({
        filename: "falso.pdf",
        declaredMimeType: "application/pdf",
        buffer: pngHeader,
      })
    ).rejects.toThrow(/no coincide/);
  });

  it("acepta un archivo PDF válido por firma real", async () => {
    const pdfBuffer = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF");
    const result = await validateUploadedFile({
      filename: "guia-ia.pdf",
      declaredMimeType: "application/pdf",
      buffer: pdfBuffer,
    });
    expect(result.extension).toBe("pdf");
    expect(result.category).toBe("pdf");
    expect(result.mimeType).toBe("application/pdf");
  });

  it("acepta un archivo TXT de texto válido y rechaza binarios como TXT", async () => {
    const validTxt = await validateUploadedFile({
      filename: "prompts.txt",
      declaredMimeType: "text/plain",
      buffer: Buffer.from("Lista de prompts para docentes\n"),
    });
    expect(validTxt.extension).toBe("txt");

    await expect(
      validateUploadedFile({
        filename: "binario.txt",
        declaredMimeType: "text/plain",
        buffer: Buffer.from([0x00, 0x01, 0x02, 0x03]),
      })
    ).rejects.toThrow(/binarios/);
  });

  it("bloquea path traversal en rutas de almacenamiento", () => {
    expect(() => resolveSafeStoragePath("../../etc/passwd")).toThrow(
      /path traversal/i
    );
    expect(() => resolveSafeStoragePath("../.env")).toThrow(/path traversal/i);
  });

  it("sanitiza nombres originales peligrosos", () => {
    expect(sanitizeOriginalFilename("../../mi<archivo>?.pdf")).toBe(
      "mi_archivo__.pdf"
    );
  });
});
