import { z } from "zod";
import { isValidRut } from "@/lib/rut";

export const repetitiveTaskSchema = z.object({
  taskText: z
    .string()
    .trim()
    .min(8, "Describe tu tarea repetitiva con al menos 8 caracteres.")
    .max(1500, "El comentario es demasiado largo (máximo 1500 caracteres)."),
  frequency: z.string().trim().max(60).optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual."),
    newPassword: z
      .string()
      .min(10, "La nueva contraseña debe tener al menos 10 caracteres.")
      .max(128, "La contraseña es demasiado larga."),
    confirmPassword: z.string().min(1, "Confirma tu nueva contraseña."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

export const publishStatusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const resourceGuideImageSchema = z.union([
  z.string().trim().min(1).max(500),
  z.object({
    url: z.string().trim().min(1).max(500),
    caption: z.string().trim().max(300).optional().nullable(),
  }),
]);

export const courseCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre de la categoría debe tener al menos 2 caracteres.")
    .max(80),
});

export const courseSchema = z.object({
  title: z.string().trim().min(3, "El título debe tener al menos 3 caracteres.").max(180),
  slug: z
    .string()
    .trim()
    .min(2, "El slug es obligatorio.")
    .max(180)
    .regex(slugRegex, "El slug solo puede contener minúsculas, números y guiones."),
  description: z.string().trim().min(10, "La descripción debe tener al menos 10 caracteres."),
  coverImage: z.string().trim().max(500).optional().nullable(),
  categoryIds: z.array(z.string().min(1)).optional().default([]),
  status: publishStatusSchema.default("DRAFT"),
  position: z.coerce.number().int().min(0).default(0),
});

export const levelSchema = z.object({
  courseId: z.string().min(1, "Debes seleccionar una capacitación."),
  title: z.string().trim().min(2, "El título debe tener al menos 2 caracteres.").max(180),
  slug: z
    .string()
    .trim()
    .min(2, "El slug es obligatorio.")
    .max(180)
    .regex(slugRegex, "El slug solo puede contener minúsculas, números y guiones."),
  description: z.string().trim().min(5, "La descripción es obligatoria."),
  coverImage: z.string().trim().max(500).optional().nullable(),
  gallery: z.array(resourceGuideImageSchema).max(12).optional().nullable(),
  status: publishStatusSchema.default("DRAFT"),
  position: z.coerce.number().int().min(0).default(0),
});

export const topicSchema = z.object({
  levelId: z.string().min(1, "Debes seleccionar un nivel."),
  title: z.string().trim().min(3, "El título debe tener al menos 3 caracteres.").max(180),
  slug: z
    .string()
    .trim()
    .min(2, "El slug es obligatorio.")
    .max(180)
    .regex(slugRegex, "El slug solo puede contener minúsculas, números y guiones."),
  description: z.string().trim().min(5, "La descripción es obligatoria."),
  coverImage: z.string().trim().max(500).optional().nullable(),
  gallery: z.array(resourceGuideImageSchema).max(12).optional().nullable(),
  status: publishStatusSchema.default("DRAFT"),
  position: z.coerce.number().int().min(0).default(0),
});

export const lessonToolSchema = z.object({
  name: z.string().trim().min(1, "El nombre de la herramienta es obligatorio.").max(80),
  url: z
    .string()
    .trim()
    .url("La URL de la herramienta debe ser válida.")
    .refine((u) => u.startsWith("http://") || u.startsWith("https://")),
  description: z.string().trim().min(3, "Indica qué hacer en esta herramienta.").max(400),
});

export const lessonMiniQuizOptionSchema = z.object({
  text: z.string().trim().min(1).max(300),
  isCorrect: z.boolean(),
  explanation: z.string().trim().max(500).optional().nullable(),
});

export const lessonMiniQuizQuestionSchema = z
  .object({
    prompt: z.string().trim().min(3).max(400),
    options: z
      .array(lessonMiniQuizOptionSchema)
      .min(3, "Cada pregunta de la mini evaluación debe tener 3 alternativas.")
      .max(3, "Cada pregunta de la mini evaluación debe tener 3 alternativas."),
  })
  .refine((q) => q.options.filter((o) => o.isCorrect).length === 1, {
    message: "Cada pregunta debe tener exactamente 1 respuesta correcta.",
  });

export const lessonActivitySchema = z.object({
  title: z.string().trim().min(2).max(200),
  instructions: z.string().trim().min(3).max(2000),
  teacherExample: z.string().trim().max(1000).optional().nullable(),
  staffExample: z.string().trim().max(1000).optional().nullable(),
});

export const lessonSchema = z.object({
  topicId: z.string().min(1, "Debes seleccionar un tema."),
  title: z.string().trim().min(3, "El título debe tener al menos 3 caracteres.").max(200),
  slug: z
    .string()
    .trim()
    .min(2, "El slug es obligatorio.")
    .max(200)
    .regex(slugRegex, "El slug solo puede contener minúsculas, números y guiones."),
  summary: z.string().trim().min(10, "El resumen debe tener al menos 10 caracteres."),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  targetAudience: z.string().trim().max(40).optional().nullable(),
  learningObjectives: z.array(z.string().trim().min(1).max(300)).optional().nullable(),
  content: z.record(z.unknown()),
  activity: lessonActivitySchema.optional().nullable(),
  tools: z.array(lessonToolSchema).optional().nullable(),
  miniQuiz: z.array(lessonMiniQuizQuestionSchema).max(3).optional().nullable(),
  estimatedMinutes: z.coerce.number().int().min(1).max(300).default(10),
  position: z.coerce.number().int().min(0).default(0),
  status: publishStatusSchema.default("DRAFT"),
});

export const resourceUsageGuideSchema = z.object({
  toolName: z.string().trim().max(80).optional().nullable(),
  toolUrl: z
    .string()
    .trim()
    .url("La URL de la herramienta debe ser válida.")
    .optional()
    .nullable()
    .or(z.literal("")),
  summary: z.string().trim().max(2000).optional().nullable(),
  promptExample: z.string().trim().max(10000).optional().nullable(),
  steps: z.array(z.string().trim().min(1).max(1000)).optional().nullable(),
  images: z.array(resourceGuideImageSchema).optional().nullable(),
});

export const resourceUsageGuidesSchema = z.union([
  resourceUsageGuideSchema,
  z.array(resourceUsageGuideSchema),
]);

export const resourceLinkSchema = z.object({
  title: z.string().trim().min(2, "El título es obligatorio.").max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  externalUrl: z
    .string()
    .trim()
    .url("Ingresa una URL válida (ej. https://...).")
    .refine(
      (u) => u.startsWith("http://") || u.startsWith("https://"),
      "La URL debe comenzar con http:// o https://"
    ),
  levelId: z.string().trim().optional().nullable(),
  lessonId: z.string().trim().optional().nullable(),
  toolId: z.string().trim().optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  usageGuide: resourceUsageGuidesSchema.optional().nullable(),
});

export const resourceUpdateSchema = z.object({
  title: z.string().trim().min(2, "El título es obligatorio.").max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  externalUrl: z
    .string()
    .trim()
    .url("Ingresa una URL válida (ej. https://...).")
    .optional()
    .nullable(),
  levelId: z.string().trim().optional().nullable(),
  lessonId: z.string().trim().optional().nullable(),
  toolId: z.string().trim().optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  usageGuide: resourceUsageGuidesSchema.optional().nullable(),
  removeFile: z.boolean().optional(),
});

export const topicImportSchema = z.object({
  topicId: z.string().trim().optional(),
  levelId: z.string().trim().optional(),
  title: z.string().trim().min(3, "El título del tema debe tener al menos 3 caracteres.").max(180),
  slug: z
    .string()
    .trim()
    .max(180)
    .regex(slugRegex, "El slug del tema solo puede contener minúsculas, números y guiones.")
    .optional(),
  description: z.string().trim().min(5, "La descripción del tema es obligatoria."),
  coverImage: z.string().trim().max(500).optional().nullable(),
  gallery: z.array(resourceGuideImageSchema).max(12).optional().nullable(),
  status: publishStatusSchema.default("DRAFT"),
  position: z.coerce.number().int().min(0).default(1),
  lessons: z
    .array(
      z.object({
        id: z.string().trim().optional(),
        title: z.string().trim().min(3, "El título de la lección debe tener al menos 3 caracteres.").max(200),
        slug: z
          .string()
          .trim()
          .max(200)
          .regex(slugRegex, "El slug de la lección solo puede contener minúsculas, números y guiones.")
          .optional(),
        summary: z.string().trim().min(5, "El resumen de la lección es obligatorio."),
        imageUrl: z.string().trim().max(500).optional().nullable(),
        targetAudience: z.string().trim().max(40).optional().nullable(),
        learningObjectives: z.array(z.string().trim().min(1).max(300)).optional().nullable(),
        estimatedMinutes: z.coerce.number().int().min(1).max(300).default(10),
        position: z.coerce.number().int().min(0).optional(),
        status: publishStatusSchema.default("DRAFT"),
        content: z.record(z.unknown()),
        activity: lessonActivitySchema.optional().nullable(),
        tools: z.array(lessonToolSchema).optional().nullable(),
        miniQuiz: z.array(lessonMiniQuizQuestionSchema).max(3).optional().nullable(),
      })
    )
    .default([]),
});

export const participantLoginSchema = z.object({
  rut: z
    .string()
    .trim()
    .refine(isValidRut, "Ingresa un RUT chileno válido (ej. 11.111.111-1)."),
});

export const participantEnterSchema = z.object({
  rut: z
    .string()
    .trim()
    .refine(isValidRut, "Ingresa un RUT chileno válido (ej. 11.111.111-1)."),
  fullName: z
    .string()
    .trim()
    .min(3, "Ingresa tu nombre completo (mínimo 3 caracteres).")
    .max(150, "El nombre es demasiado largo."),
});

export const evaluationLevelSchema = z.enum(["BASICO", "NORMAL", "AVANZADO"]);

export const evaluationOptionSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "El texto de la alternativa es obligatorio.")
    .max(500),
  isCorrect: z.boolean(),
  explanation: z.string().trim().max(1500).optional().nullable(),
});

export const evaluationQuestionSchema = z
  .object({
    prompt: z
      .string()
      .trim()
      .min(5, "El enunciado de la pregunta debe tener al menos 5 caracteres."),
    options: z
      .array(evaluationOptionSchema)
      .min(3, "Cada pregunta debe tener al menos 3 alternativas.")
      .max(5, "Cada pregunta puede tener como máximo 5 alternativas."),
  })
  .refine((q) => q.options.filter((o) => o.isCorrect).length === 1, {
    message: "Cada pregunta debe tener exactamente 1 alternativa correcta.",
    path: ["options"],
  })
  .refine(
    (q) =>
      q.options.every(
        (o) =>
          o.isCorrect || (o.explanation && o.explanation.trim().length > 0)
      ),
    {
      message:
        "Cada alternativa incorrecta debe incluir una aclaración explicativa.",
      path: ["options"],
    }
  );

export const evaluationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "El título debe tener al menos 3 caracteres.")
    .max(200),
  slug: z
    .string()
    .trim()
    .min(2, "El slug es obligatorio.")
    .max(200)
    .regex(
      slugRegex,
      "El slug solo puede contener minúsculas, números y guiones."
    ),
  description: z
    .string()
    .trim()
    .min(5, "La descripción debe tener al menos 5 caracteres."),
  level: evaluationLevelSchema.default("BASICO"),
  courseId: z.string().trim().optional().nullable(),
  status: publishStatusSchema.default("DRAFT"),
  questions: z
    .array(evaluationQuestionSchema)
    .min(1, "La evaluación debe tener al menos 1 pregunta."),
});

export const evaluationImportSchema = z.object({
  evaluationId: z.string().trim().optional(),
  title: z
    .string()
    .trim()
    .min(3, "El título debe tener al menos 3 caracteres.")
    .max(200),
  slug: z
    .string()
    .trim()
    .max(200)
    .regex(
      slugRegex,
      "El slug solo puede contener minúsculas, números y guiones."
    )
    .optional(),
  description: z
    .string()
    .trim()
    .min(5, "La descripción debe tener al menos 5 caracteres."),
  level: evaluationLevelSchema.default("BASICO"),
  courseId: z.string().trim().optional().nullable(),
  status: publishStatusSchema.default("DRAFT"),
  questions: z
    .array(evaluationQuestionSchema)
    .min(1, "La evaluación debe tener al menos 1 pregunta."),
});

export const evaluationSubmitSchema = z.object({
  rut: z
    .string()
    .trim()
    .refine(isValidRut, "Ingresa un RUT chileno válido (ej. 11.111.111-1)."),
  fullName: z
    .string()
    .trim()
    .min(3, "Ingresa tu nombre completo.")
    .max(150),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        optionId: z.string().min(1),
      })
    )
    .min(1, "Debes responder todas las preguntas."),
});

export const toolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120),
  slug: z
    .string()
    .trim()
    .min(2, "El slug es obligatorio.")
    .max(140)
    .regex(slugRegex, "El slug solo puede contener minúsculas, números y guiones."),
  category: z
    .string()
    .trim()
    .min(2, "La categoría es obligatoria.")
    .max(80),
  description: z
    .string()
    .trim()
    .min(5, "La descripción debe tener al menos 5 caracteres."),
  howToUse: z.string().trim().max(2000).optional().nullable(),
  url: z
    .string()
    .trim()
    .url("Ingresa una URL válida (ej. https://...).")
    .refine(
      (u) => u.startsWith("http://") || u.startsWith("https://"),
      "La URL debe comenzar con http:// o https://"
    ),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  videoUrl: z.string().trim().max(500).optional().nullable(),
  images: z
    .array(z.string().trim().min(1).max(500))
    .max(3, "Puedes agregar hasta 3 fotos opcionales.")
    .optional()
    .nullable(),
  content: z.record(z.unknown()).optional().nullable(),
  resourceIds: z.array(z.string().min(1)).optional().nullable(),
  levelIds: z.array(z.string().min(1)).optional().nullable(),
  status: publishStatusSchema.default("DRAFT"),
  position: z.coerce.number().int().min(0).default(0),
});

export const toolImportSchema = toolSchema.extend({
  toolId: z.string().trim().optional(),
  slug: z
    .string()
    .trim()
    .max(140)
    .regex(slugRegex, "El slug solo puede contener minúsculas, números y guiones.")
    .optional(),
});
