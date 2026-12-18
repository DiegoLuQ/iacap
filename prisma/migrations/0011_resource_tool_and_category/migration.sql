-- AlterTable
ALTER TABLE `Resource`
    ADD COLUMN `toolId` VARCHAR(191) NULL,
    ADD COLUMN `category` VARCHAR(80) NULL;

-- CreateIndex
CREATE INDEX `Resource_toolId_deletedAt_idx` ON `Resource`(`toolId`, `deletedAt`);

-- AddForeignKey
ALTER TABLE `Resource` ADD CONSTRAINT `Resource_toolId_fkey` FOREIGN KEY (`toolId`) REFERENCES `Tool`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
