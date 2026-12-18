import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/utils";
import {
  changePasswordSchema,
  courseSchema,
  lessonSchema,
} from "@/lib/validations/schemas";

describe("Validaciones Zod y utilidades", () => {
  it("genera slugs limpios en español", () => {
    expect(slugify("Introducción a la Inteligencia Artificial")).toBe(
      "introduccion-a-la-inteligencia-artificial"
    );
    expect(slugify("  Cómo crear buenos prompts! ")).toBe(
      "como-crear-buenos-prompts"
    );
  });

  it("valida creación de curso y rechaza slugs inválidos", () => {
    const ok = courseSchema.safeParse({
      title: "Excel para Gestión",
      slug: "excel-para-gestion",
      description: "Capacitación práctica para equipos administrativos.",
      status: "PUBLISHED",
      position: 1,
    });
    expect(ok.success).toBe(true);

    const bad = courseSchema.safeParse({
      title: "Excel",
      slug: "Excel Con Espacios",
      description: "Descripción válida.",
    });
    expect(bad.success).toBe(false);
  });

  it("valida lección con contenido Tiptap JSON", () => {
    const ok = lessonSchema.safeParse({
      topicId: "topic_123",
      title: "Primera lección",
      slug: "primera-leccion",
      summary: "Resumen detallado de la primera lección del curso.",
      content: { type: "doc", content: [] },
      estimatedMinutes: 15,
      position: 1,
      status: "DRAFT",
    });
    expect(ok.success).toBe(true);
  });

  it("valida coincidencia de contraseñas al cambiar clave", () => {
    const mismatch = changePasswordSchema.safeParse({
      currentPassword: "old",
      newPassword: "NuevaClaveSegura123",
      confirmPassword: "OtraClave123",
    });
    expect(mismatch.success).toBe(false);
  });
});
