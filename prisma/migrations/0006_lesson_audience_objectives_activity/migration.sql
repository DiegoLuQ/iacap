-- AlterTable
ALTER TABLE `Lesson`
    ADD COLUMN `targetAudience` VARCHAR(40) NULL,
    ADD COLUMN `learningObjectives` JSON NULL,
    ADD COLUMN `activity` JSON NULL;
