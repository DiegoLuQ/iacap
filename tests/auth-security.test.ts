import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("Seguridad y Autenticación", () => {
  it("genera hashes Argon2id válidos y verifica contraseñas", async () => {
    const hash = await hashPassword("ClaveSegura#2026");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(hash, "ClaveSegura#2026")).toBe(true);
    expect(await verifyPassword(hash, "Incorrecta")).toBe(false);
  });

  it("genera tokens aleatorios y almacena únicamente el hash SHA-256", () => {
    const token = generateSessionToken();
    const hash = hashSessionToken(token);
    expect(token).toHaveLength(64);
    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(token);
  });

  it("aplica rate limiting tras múltiples intentos y permite reiniciar", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    resetRateLimit(key);
    expect(checkRateLimit(key, 2, 60000).allowed).toBe(true);
  });

  it("rechaza solicitudes POST con Origin distinto al Host (CSRF)", () => {
    const req = new NextRequest("http://localhost:3000/api/admin/courses", {
      method: "POST",
      headers: {
        host: "aicap.institucion.cl",
        origin: "https://atacante.evil.com",
      },
    });
    const res = verifyCsrfOrigin(req);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(403);
  });

  it("permite solicitudes POST cuando Origin coincide con Host", () => {
    const req = new NextRequest("https://aicap.institucion.cl/api/admin/courses", {
      method: "POST",
      headers: {
        host: "aicap.institucion.cl",
        origin: "https://aicap.institucion.cl",
      },
    });
    const res = verifyCsrfOrigin(req);
    expect(res).toBeNull();
  });
});
