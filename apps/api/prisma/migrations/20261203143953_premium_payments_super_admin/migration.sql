/*
  Warnings:

  - Added the required column `purpose` to the `Payment` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `Listing` MODIFY `status` ENUM('DRAFT', 'AWAITING_PAYMENT', 'PENDING', 'ACTIVE', 'RENTED', 'EXPIRED', 'REJECTED') NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE `Payment` ADD COLUMN `adminNote` VARCHAR(255) NULL,
    ADD COLUMN `listingId` VARCHAR(191) NULL,
    ADD COLUMN `purpose` ENUM('AD_POST', 'CONTACT_PASS') NOT NULL,
    ADD COLUMN `reviewedAt` DATETIME(3) NULL,
    ADD COLUMN `reviewedById` VARCHAR(191) NULL,
    ADD COLUMN `senderPhone` VARCHAR(15) NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- AlterTable
ALTER TABLE `User` ADD COLUMN `contactPassUntil` DATETIME(3) NULL,
    ADD COLUMN `passwordHash` VARCHAR(255) NULL,
    MODIFY `role` ENUM('TENANT', 'LANDLORD', 'ADMIN', 'SUPER_ADMIN') NOT NULL DEFAULT 'TENANT';

-- CreateTable
CREATE TABLE `SiteSetting` (
    `key` VARCHAR(50) NOT NULL,
    `value` VARCHAR(255) NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Payment_status_createdAt_idx` ON `Payment`(`status`, `createdAt`);

-- CreateIndex
CREATE INDEX `Payment_listingId_idx` ON `Payment`(`listingId`);

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `Listing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
