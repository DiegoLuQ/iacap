-- AlterTable
ALTER TABLE `Resource` ADD COLUMN `levelId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `Resource_levelId_deletedAt_idx` ON `Resource`(`levelId`, `deletedAt`);

-- AddForeignKey
ALTER TABLE `Resource` ADD CONSTRAINT `Resource_levelId_fkey` FOREIGN KEY (`levelId`) REFERENCES `Level`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
