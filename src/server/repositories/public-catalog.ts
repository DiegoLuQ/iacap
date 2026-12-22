import { PublishStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getPublishedCourses() {
  return prisma.course.findMany({
    where: {
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: {
      categories: {
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true },
      },
      _count: {
        select: {
          levels: {
            where: {
              status: PublishStatus.PUBLISHED,
              deletedAt: null,
            },
          },
        },
      },
    },
  });
}

export async function getPublishedCourseBySlug(courseSlug: string) {
  return prisma.course.findFirst({
    where: {
      slug: courseSlug,
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    include: {
      levels: {
        where: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
        },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        include: {
          tools: {
            where: {
              status: PublishStatus.PUBLISHED,
              deletedAt: null,
            },
            select: { id: true },
          },
          _count: {
            select: {
              resources: {
                where: { deletedAt: null },
              },
            },
          },
          topics: {
            where: {
              status: PublishStatus.PUBLISHED,
              deletedAt: null,
            },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            include: {
              lessons: {
                where: {
                  status: PublishStatus.PUBLISHED,
                  deletedAt: null,
                },
                select: {
                  id: true,
                  miniQuiz: true,
                  _count: {
                    select: {
                      resources: {
                        where: { deletedAt: null },
                      },
                    },
                  },
                },
              },
              _count: {
                select: {
                  lessons: {
                    where: {
                      status: PublishStatus.PUBLISHED,
                      deletedAt: null,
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
}

export async function getPublishedLevelBySlugs(
  courseSlug: string,
  levelSlug: string
) {
  const course = await prisma.course.findFirst({
    where: {
      slug: courseSlug,
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    select: { id: true, title: true, slug: true },
  });
  if (!course) return null;

  const level = await prisma.level.findFirst({
    where: {
      courseId: course.id,
      slug: levelSlug,
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    include: {
      tools: {
        where: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
        },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
      topics: {
        where: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
        },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        include: {
          lessons: {
            where: {
              status: PublishStatus.PUBLISHED,
              deletedAt: null,
            },
            select: {
              id: true,
              miniQuiz: true,
            },
          },
          _count: {
            select: {
              lessons: {
                where: {
                  status: PublishStatus.PUBLISHED,
                  deletedAt: null,
                },
              },
            },
          },
        },
      },
      resources: {
        where: { deletedAt: null },
        orderBy: [{ toolPosition: "asc" }, { createdAt: "asc" }],
        include: {
          attachments: {
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });

  if (!level) return null;
  return { course, level };
}

export async function getPublishedTopicBySlugs(
  courseSlug: string,
  levelSlug: string,
  topicSlug: string
) {
  const levelData = await getPublishedLevelBySlugs(courseSlug, levelSlug);
  if (!levelData) return null;

  const topic = await prisma.topic.findFirst({
    where: {
      levelId: levelData.level.id,
      slug: topicSlug,
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    include: {
      lessons: {
        where: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
        },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          slug: true,
          summary: true,
          estimatedMinutes: true,
          position: true,
          publishedAt: true,
          miniQuiz: true,
          _count: {
            select: {
              resources: {
                where: { deletedAt: null },
              },
            },
          },
        },
      },
    },
  });

  if (!topic) return null;
  return { ...levelData, topic };
}

export async function getPublishedLessonBySlugs(
  courseSlug: string,
  levelSlug: string,
  topicSlug: string,
  lessonSlug: string
) {
  const topicData = await getPublishedTopicBySlugs(
    courseSlug,
    levelSlug,
    topicSlug
  );
  if (!topicData) return null;

  const lesson = await prisma.lesson.findFirst({
    where: {
      topicId: topicData.topic.id,
      slug: lessonSlug,
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    include: {
      resources: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!lesson) return null;

  const siblings = topicData.topic.lessons;
  const currentIndex = siblings.findIndex((l) => l.id === lesson.id);
  const previousLesson = currentIndex > 0 ? siblings[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < siblings.length - 1
      ? siblings[currentIndex + 1]
      : null;

  return {
    ...topicData,
    lesson,
    previousLesson,
    nextLesson,
  };
}

export async function getParticipantPassedLessonIds(
  participantId: string | undefined,
  lessonIds: string[]
): Promise<Set<string>> {
  if (!participantId || lessonIds.length === 0) return new Set();
  const rows = await prisma.lessonQuizAttempt.findMany({
    where: {
      participantId,
      lessonId: { in: lessonIds },
      passed: true,
    },
    select: { lessonId: true },
    distinct: ["lessonId"],
  });
  return new Set(rows.map((r) => r.lessonId));
}

export async function getPublishedTools() {
  return prisma.tool.findMany({
    where: {
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
  });
}

export async function getPublishedToolBySlug(slug: string) {
  return prisma.tool.findFirst({
    where: {
      slug,
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    include: {
      resources: {
        where: { deletedAt: null },
        orderBy: [{ toolPosition: "asc" }, { createdAt: "asc" }],
        include: {
          attachments: {
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });
}

export async function getPublishedCatalogResources() {
  const resources = await prisma.resource.findMany({
    where: {
      deletedAt: null,
      OR: [
        {
          AND: [{ levelId: null }, { lessonId: null }, { toolId: null }],
        },
        {
          tool: {
            deletedAt: null,
            status: PublishStatus.PUBLISHED,
          },
        },
        {
          level: {
            deletedAt: null,
            status: PublishStatus.PUBLISHED,
            course: {
              deletedAt: null,
              status: PublishStatus.PUBLISHED,
            },
          },
        },
        {
          lesson: {
            deletedAt: null,
            status: PublishStatus.PUBLISHED,
            topic: {
              deletedAt: null,
              status: PublishStatus.PUBLISHED,
              level: {
                deletedAt: null,
                status: PublishStatus.PUBLISHED,
                course: {
                  deletedAt: null,
                  status: PublishStatus.PUBLISHED,
                },
              },
            },
          },
        },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      attachments: {
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
      level: {
        select: {
          id: true,
          title: true,
          slug: true,
          position: true,
          course: { select: { title: true, slug: true } },
        },
      },
      lesson: {
        select: {
          id: true,
          title: true,
          topic: {
            select: {
              level: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  position: true,
                  course: { select: { title: true, slug: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  return resources.map((r) => {
    const resolvedLevel = r.level ?? r.lesson?.topic.level ?? null;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      externalUrl: r.externalUrl,
      usageGuide: r.usageGuide,
      resourceCategory: r.category,
      extension: r.extension,
      fileSize: r.fileSize,
      originalFilename: r.originalFilename,
      storagePath: r.storagePath,
      attachments: r.attachments,
      category: resolvedLevel ? resolvedLevel.title : "General",
      categoryOrder: resolvedLevel ? resolvedLevel.position : 999,
      courseTitle: resolvedLevel?.course.title ?? "",
      lessonTitle: r.lesson?.title ?? null,
    };
  });
}
