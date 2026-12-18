import { PublishStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getAdminDashboardStats() {
  const [
    totalCourses,
    publishedCourses,
    totalLevels,
    publishedLevels,
    totalTopics,
    publishedTopics,
    totalLessons,
    publishedLessons,
    totalResources,
    recentLessons,
    recentCourses,
    recentResources,
  ] = await Promise.all([
    prisma.course.count({ where: { deletedAt: null } }),
    prisma.course.count({
      where: { deletedAt: null, status: PublishStatus.PUBLISHED },
    }),
    prisma.level.count({ where: { deletedAt: null } }),
    prisma.level.count({
      where: { deletedAt: null, status: PublishStatus.PUBLISHED },
    }),
    prisma.topic.count({ where: { deletedAt: null } }),
    prisma.topic.count({
      where: { deletedAt: null, status: PublishStatus.PUBLISHED },
    }),
    prisma.lesson.count({ where: { deletedAt: null } }),
    prisma.lesson.count({
      where: { deletedAt: null, status: PublishStatus.PUBLISHED },
    }),
    prisma.resource.count({ where: { deletedAt: null } }),
    prisma.lesson.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true,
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
    }),
    prisma.course.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.resource.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        extension: true,
        fileSize: true,
        createdAt: true,
      },
    }),
  ]);

  const totalPublished =
    publishedCourses + publishedLevels + publishedTopics + publishedLessons;
  const totalDraft =
    totalCourses -
    publishedCourses +
    (totalLevels - publishedLevels) +
    (totalTopics - publishedTopics) +
    (totalLessons - publishedLessons);

  return {
    counts: {
      courses: totalCourses,
      levels: totalLevels,
      topics: totalTopics,
      lessons: totalLessons,
      resources: totalResources,
      published: totalPublished,
      draft: totalDraft,
    },
    recentLessons,
    recentCourses,
    recentResources,
  };
}
