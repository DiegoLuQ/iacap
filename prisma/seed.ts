import { Prisma, PrismaClient, PublishStatus } from "@prisma/client";

const prisma = new PrismaClient();

function tiptapDoc(nodes: Prisma.InputJsonValue[]): Prisma.InputJsonValue {
  return {
    type: "doc",
    content: nodes,
  };
}

function heading(level: 2 | 3, text: string) {
  return {
    type: "heading",
    attrs: { level },
    content: [{ type: "text", text }],
  };
}

function paragraph(text: string) {
  return {
    type: "paragraph",
    content: [{ type: "text", text }],
  };
}

function bulletList(items: string[]) {
  return {
    type: "bulletList",
    content: items.map((item) => ({
      type: "listItem",
      content: [paragraph(item)],
    })),
  };
}

function blockquote(text: string) {
  return {
    type: "blockquote",
    content: [paragraph(text)],
  };
}

async function main() {
  console.log("Ejecutando seed inicial de AiCap...");

  const course = await prisma.course.upsert({
    where: { slug: "capacitacion-en-inteligencia-artificial" },
    update: {},
    create: {
      title: "Capacitación en Inteligencia Artificial",
      slug: "capacitacion-en-inteligencia-artificial",
      description:
        "Aprende a utilizar herramientas de Inteligencia Artificial para mejorar tus actividades educativas y administrativas.",
      status: PublishStatus.PUBLISHED,
      position: 1,
    },
  });

  // Niveles
  const basicLevel = await prisma.level.upsert({
    where: {
      courseId_slug: { courseId: course.id, slug: "basico" },
    },
    update: {},
    create: {
      courseId: course.id,
      title: "Básico",
      slug: "basico",
      description:
        "Fundamentos de la Inteligencia Artificial generativa, primeros pasos con asistentes conversacionales y buenas prácticas de uso institucional.",
      position: 1,
      status: PublishStatus.PUBLISHED,
    },
  });

  const intermediateLevel = await prisma.level.upsert({
    where: {
      courseId_slug: { courseId: course.id, slug: "intermedio" },
    },
    update: {},
    create: {
      courseId: course.id,
      title: "Intermedio",
      slug: "intermedio",
      description:
        "Técnicas avanzadas de redacción de prompts, trabajo con documentos, diseño de material didáctico y análisis de información.",
      position: 2,
      status: PublishStatus.DRAFT,
    },
  });

  const advancedLevel = await prisma.level.upsert({
    where: {
      courseId_slug: { courseId: course.id, slug: "avanzado" },
    },
    update: {},
    create: {
      courseId: course.id,
      title: "Avanzado",
      slug: "avanzado",
      description:
        "Automatización de flujos de trabajo, integración de herramientas y aplicaciones estratégicas a nivel institucional.",
      position: 3,
      status: PublishStatus.DRAFT,
    },
  });

  // Temas Nivel Básico
  const basicTopics = [
    {
      title: "Introducción a la Inteligencia Artificial",
      slug: "introduccion-a-la-inteligencia-artificial",
      description:
        "Qué es la Inteligencia Artificial, cómo funciona la IA generativa y qué oportunidades abre en el ámbito escolar.",
      position: 1,
      status: PublishStatus.PUBLISHED,
    },
    {
      title: "Conociendo ChatGPT, Gemini y Claude",
      slug: "conociendo-chatgpt-gemini-y-claude",
      description:
        "Comparativa práctica de los principales asistentes de IA disponibles y cuándo conviene utilizar cada uno.",
      position: 2,
      status: PublishStatus.PUBLISHED,
    },
    {
      title: "Cómo crear buenos prompts",
      slug: "como-crear-buenos-prompts",
      description:
        "Estructura clara para formular instrucciones efectivas y obtener respuestas útiles para la labor docente y administrativa.",
      position: 3,
      status: PublishStatus.PUBLISHED,
    },
    {
      title: "Aplicaciones prácticas en el colegio",
      slug: "aplicaciones-practicas-en-el-colegio",
      description:
        "Casos de uso concretos para planificación de clases, comunicaciones institucionales y gestión diaria.",
      position: 4,
      status: PublishStatus.DRAFT,
    },
    {
      title: "Seguridad y uso responsable",
      slug: "seguridad-y-uso-responsable",
      description:
        "Cuidado de datos personales de estudiantes y funcionarios, verificación de fuentes y criterios éticos.",
      position: 5,
      status: PublishStatus.DRAFT,
    },
  ];

  const createdBasicTopics: Record<string, string> = {};
  for (const t of basicTopics) {
    const topic = await prisma.topic.upsert({
      where: { levelId_slug: { levelId: basicLevel.id, slug: t.slug } },
      update: {},
      create: {
        levelId: basicLevel.id,
        ...t,
      },
    });
    createdBasicTopics[t.slug] = topic.id;
  }

  // Temas Nivel Intermedio (borrador)
  const intermediateTopics = [
    {
      title: "Prompts avanzados",
      slug: "prompts-avanzados",
      description: "Técnicas iterativas, asignación de roles, ejemplos guiados y formatos estructurados.",
      position: 1,
    },
    {
      title: "Trabajo con documentos",
      slug: "trabajo-con-documentos",
      description: "Resumen, extracción de ideas clave y redacción asistida a partir de reglamentos y actas.",
      position: 2,
    },
    {
      title: "Creación de material educativo",
      slug: "creacion-de-material-educativo",
      description: "Diseño de guías, rúbricas, evaluaciones formativas y actividades diferenciadas.",
      position: 3,
    },
    {
      title: "Análisis de información",
      slug: "analisis-de-informacion",
      description: "Organización de datos escolares, encuestas y reportes de gestión.",
      position: 4,
    },
    {
      title: "Productividad con IA",
      slug: "productividad-con-ia",
      description: "Optimización de tareas administrativas recurrentes y gestión del tiempo.",
      position: 5,
    },
  ];

  for (const t of intermediateTopics) {
    await prisma.topic.upsert({
      where: { levelId_slug: { levelId: intermediateLevel.id, slug: t.slug } },
      update: {},
      create: {
        levelId: intermediateLevel.id,
        ...t,
        status: PublishStatus.DRAFT,
      },
    });
  }

  // Temas Nivel Avanzado (borrador)
  const advancedTopics = [
    {
      title: "Automatización de tareas",
      slug: "automatizacion-de-tareas",
      description: "Conexión de herramientas para reducir trabajo manual repetitivo.",
      position: 1,
    },
    {
      title: "Flujos de trabajo",
      slug: "flujos-de-trabajo",
      description: "Diseño de procesos paso a paso asistidos por IA para equipos de gestión.",
      position: 2,
    },
    {
      title: "Análisis avanzado",
      slug: "analisis-avanzado",
      description: "Interpretación de indicadores institucionales y generación de informes ejecutivos.",
      position: 3,
    },
    {
      title: "Integración de herramientas",
      slug: "integracion-de-herramientas",
      description: "Uso combinado de suites ofimáticas, formularios y asistentes de IA.",
      position: 4,
    },
    {
      title: "Aplicaciones institucionales",
      slug: "aplicaciones-institucionales",
      description: "Lineamientos y proyectos piloto para todo el establecimiento educacional.",
      position: 5,
    },
  ];

  for (const t of advancedTopics) {
    await prisma.topic.upsert({
      where: { levelId_slug: { levelId: advancedLevel.id, slug: t.slug } },
      update: {},
      create: {
        levelId: advancedLevel.id,
        ...t,
        status: PublishStatus.DRAFT,
      },
    });
  }

  // Lecciones demostrativas reales en español
  const lessonsData = [
    {
      topicId: createdBasicTopics["introduccion-a-la-inteligencia-artificial"],
      title: "¿Qué es la Inteligencia Artificial y cómo apoya la labor educativa?",
      slug: "que-es-la-inteligencia-artificial",
      summary:
        "Comprende de manera sencilla qué es la IA generativa, sus alcances reales y cómo puede convertirse en un apoyo cotidiano para docentes y administrativos.",
      estimatedMinutes: 8,
      position: 1,
      status: PublishStatus.PUBLISHED,
      publishedAt: new Date(),
      content: tiptapDoc([
        heading(2, "Una herramienta de apoyo, no un reemplazo"),
        paragraph(
          "La Inteligencia Artificial (IA) es un conjunto de tecnologías capaces de procesar lenguaje, imágenes y datos para asistirnos en tareas que requieren comprensión y síntesis. En los establecimientos educacionales, su mayor valor está en ahorrar tiempo operativo para dedicarlo a lo más importante: el acompañamiento a los estudiantes."
        ),
        heading(3, "¿Qué puede hacer la IA generativa por tu equipo?"),
        bulletList([
          "Redactar borradores de circulares, correos institucionales y actas de reunión.",
          "Proponer ideas de actividades didácticas adaptadas a distintos niveles y cursos.",
          "Resumir documentos extensos o transformar pautas en rúbricas claras.",
          "Organizar listas de tareas, cronogramas y checklists administrativos.",
        ]),
        blockquote(
          "Importante: Toda respuesta generada por una herramienta de IA debe ser revisada por un profesional del establecimiento antes de su uso oficial."
        ),
        heading(3, "Qué debes tener en cuenta desde el primer día"),
        paragraph(
          "La IA no reemplaza el criterio pedagógico ni la normativa interna del colegio. Úsala como un asistente rápido para generar borradores, ordenar ideas y explorar alternativas."
        ),
      ]),
    },
    {
      topicId: createdBasicTopics["introduccion-a-la-inteligencia-artificial"],
      title: "Mitos y realidades sobre la IA en el colegio",
      slug: "mitos-y-realidades-ia-colegio",
      summary:
        "Aclaramos las dudas más frecuentes sobre privacidad, precisión de las respuestas y uso cotidiano en la comunidad escolar.",
      estimatedMinutes: 6,
      position: 2,
      status: PublishStatus.PUBLISHED,
      publishedAt: new Date(),
      content: tiptapDoc([
        heading(2, "Despejando dudas habituales"),
        paragraph(
          "Al comenzar a utilizar Inteligencia Artificial es normal tener preguntas sobre qué tan confiable es o si requiere conocimientos técnicos avanzados. Hoy en día interactuar con estas plataformas es tan sencillo como escribir un mensaje."
        ),
        bulletList([
          "Mito: Necesito saber programar. Realidad: Basta con escribir instrucciones claras en español.",
          "Mito: Siempre dice la verdad. Realidad: Puede cometer errores o inventar datos; siempre debemos verificar.",
          "Mito: Sirve solo para informática. Realidad: Apoya a inspectoría, UTP, convivencia escolar, administración y todas las asignaturas.",
        ]),
      ]),
    },
    {
      topicId: createdBasicTopics["conociendo-chatgpt-gemini-y-claude"],
      title: "Panorama práctico: ChatGPT, Gemini y Claude",
      slug: "panorama-chatgpt-gemini-claude",
      summary:
        "Conoce las principales características de los tres asistentes conversacionales más utilizados en educación y gestión.",
      estimatedMinutes: 10,
      position: 1,
      status: PublishStatus.PUBLISHED,
      publishedAt: new Date(),
      content: tiptapDoc([
        heading(2, "Tres asistentes, un mismo objetivo: ayudarte a trabajar mejor"),
        paragraph(
          "Aunque existen muchas herramientas de IA, la mayoría de las tareas de redacción, análisis y planificación se pueden resolver con tres grandes plataformas:"
        ),
        bulletList([
          "ChatGPT (OpenAI): Muy versátil para lluvias de ideas, redacción de guías y creación de materiales paso a paso.",
          "Gemini (Google): Excelente integración con el ecosistema Google Workspace y búsqueda de información actualizada.",
          "Claude (Anthropic): Destaca por su redacción natural en español y su capacidad para analizar documentos extensos con precisión.",
        ]),
        heading(3, "Consejo de uso institucional"),
        paragraph(
          "No necesitas dominar las tres herramientas al mismo tiempo. Elige una, familiarízate con su interfaz y comienza probando tareas pequeñas como redactar una citación o resumir una pauta."
        ),
      ]),
    },
    {
      topicId: createdBasicTopics["como-crear-buenos-prompts"],
      title: "La fórmula de los 4 elementos para un buen prompt",
      slug: "formula-4-elementos-buen-prompt",
      summary:
        "Aprende a estructurar tus peticiones usando Rol, Contexto, Tarea y Formato para obtener resultados claros al primer intento.",
      estimatedMinutes: 12,
      position: 1,
      status: PublishStatus.PUBLISHED,
      publishedAt: new Date(),
      content: tiptapDoc([
        heading(2, "¿Qué es un prompt?"),
        paragraph(
          "Un prompt es simplemente la instrucción o pregunta que le escribes a la Inteligencia Artificial. Mientras más clara sea tu instrucción, mejor será el resultado que obtendrás."
        ),
        heading(3, "Los 4 elementos recomendados"),
        bulletList([
          "1. Rol: Quién quieres que sea el asistente (ej. 'Actúa como jefe de UTP de un colegio chileno').",
          "2. Contexto: Para quién y en qué situación (ej. 'Para docentes de enseñanza media en reunión de consejo').",
          "3. Tarea: Qué necesitas exactamente (ej. 'Redacta una pauta de 5 puntos para evaluar proyectos').",
          "4. Formato: Cómo quieres la salida (ej. 'En una tabla breve con criterios y puntaje').",
        ]),
        blockquote(
          "Ejemplo completo: 'Actúa como coordinador académico. Necesito redactar un correo cordial para apoderados de 6° básico informando la fecha de la feria científica del próximo viernes. Usa un tono cercano, claro y no más de 150 palabras.'"
        ),
      ]),
    },
  ];

  for (const lesson of lessonsData) {
    await prisma.lesson.upsert({
      where: {
        topicId_slug: {
          topicId: lesson.topicId,
          slug: lesson.slug,
        },
      },
      update: {},
      create: lesson,
    });
  }

  console.log("Seed inicial completado correctamente.");
}

main()
  .catch((err) => {
    console.error("Error ejecutando seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
