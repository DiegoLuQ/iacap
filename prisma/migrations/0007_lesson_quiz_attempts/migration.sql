-- CreateTable
CREATE TABLE `LessonQuizAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `lessonId` VARCHAR(191) NOT NULL,
    `participantId` VARCHAR(191) NOT NULL,
    `rut` VARCHAR(15) NOT NULL,
    `fullName` VARCHAR(150) NOT NULL,
    `score` INTEGER NOT NULL,
    `totalQuestions` INTEGER NOT NULL,
    `passed` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LessonQuizAttempt_participantId_lessonId_passed_idx`(`participantId`, `lessonId`, `passed`),
    INDEX `LessonQuizAttempt_lessonId_createdAt_idx`(`lessonId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `LessonQuizAttempt` ADD CONSTRAINT `LessonQuizAttempt_lessonId_fkey` FOREIGN KEY (`lessonId`) REFERENCES `Lesson`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LessonQuizAttempt` ADD CONSTRAINT `LessonQuizAttempt_participantId_fkey` FOREIGN KEY (`participantId`) REFERENCES `Participant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
