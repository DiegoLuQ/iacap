import { describe, expect, it } from "vitest";
import { cleanRut, formatRut, isValidRut } from "@/lib/rut";
import { evaluationSchema } from "@/lib/validations/schemas";

describe("RUT chileno y Evaluaciones", () => {
  it("formatea RUT al patrón 11.111.111-1", () => {
    expect(formatRut("111111111")).toBe("11.111.111-1");
    expect(formatRut("11.111.111-1")).toBe("11.111.111-1");
    expect(formatRut("9876543k")).toBe("9.876.543-K");
    expect(cleanRut("11.111.111-1")).toBe("111111111");
  });

  it("valida dígito verificador Módulo 11 correctamente", () => {
    expect(isValidRut("11.111.111-1")).toBe(true);
    expect(isValidRut("11.111.111-2")).toBe(false);
    expect(isValidRut("123")).toBe(false);
  });

  it("exige entre 3 y 5 alternativas, 1 correcta y aclaración en incorrectas", () => {
    const valid = evaluationSchema.safeParse({
      title: "Evaluación IA Básica",
      slug: "evaluacion-ia-basica",
      description: "Prueba diagnóstica de nivel básico.",
      level: "BASICO",
      status: "PUBLISHED",
      questions: [
        {
          prompt: "¿Qué es un prompt en IA generativa?",
          options: [
            { text: "Una instrucción escrita para la IA", isCorrect: true },
            {
              text: "Un cable de red",
              isCorrect: false,
              explanation: "Un prompt es texto, no hardware.",
            },
            {
              text: "Un tipo de impresora",
              isCorrect: false,
              explanation: "No se relaciona con impresoras.",
            },
          ],
        },
      ],
    });
    expect(valid.success).toBe(true);

    const tooFewOptions = evaluationSchema.safeParse({
      title: "Evaluación corta",
      slug: "evaluacion-corta",
      description: "Descripción válida.",
      level: "NORMAL",
      questions: [
        {
          prompt: "Pregunta con 2 opciones",
          options: [
            { text: "A", isCorrect: true },
            { text: "B", isCorrect: false, explanation: "Aclaración" },
          ],
        },
      ],
    });
    expect(tooFewOptions.success).toBe(false);
  });
});
