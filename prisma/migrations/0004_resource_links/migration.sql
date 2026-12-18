-- AlterTable
ALTER TABLE `Resource`
    ADD COLUMN `externalUrl` VARCHAR(1000) NULL,
    MODIFY `originalFilename` VARCHAR(255) NULL,
    MODIFY `storedFilename` VARCHAR(255) NULL,
    MODIFY `storagePath` VARCHAR(500) NULL,
    MODIFY `mimeType` VARCHAR(120) NULL,
    MODIFY `fileSize` INTEGER NOT NULL DEFAULT 0;
