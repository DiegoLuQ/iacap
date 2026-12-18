-- AlterTable
ALTER TABLE `Lesson`
    ADD COLUMN `imageUrl` VARCHAR(500) NULL,
    ADD COLUMN `tools` JSON NULL,
    ADD COLUMN `miniQuiz` JSON NULL;
