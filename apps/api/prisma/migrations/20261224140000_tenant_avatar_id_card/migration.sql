-- AlterTable
ALTER TABLE `User` ADD COLUMN `avatarPublicId` VARCHAR(255) NULL,
    ADD COLUMN `avatarStorage` ENUM('LOCAL', 'CLOUDINARY') NULL,
    ADD COLUMN `idCardPublicId` VARCHAR(255) NULL,
    ADD COLUMN `idCardStorage` ENUM('LOCAL', 'CLOUDINARY') NULL,
    ADD COLUMN `idCardUploadedAt` DATETIME(3) NULL,
    ADD COLUMN `occupation` ENUM('STUDENT', 'JOB_HOLDER') NULL;

