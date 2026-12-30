-- Admins can archive an ad; its landlord has to ask an admin before it can go live again.
-- AlterTable
ALTER TABLE `Listing`
    MODIFY `status` ENUM('DRAFT', 'AWAITING_PAYMENT', 'PENDING', 'ACTIVE', 'RENTED', 'EXPIRED', 'REJECTED', 'ARCHIVED') NOT NULL DEFAULT 'PENDING',
    ADD COLUMN `archivedAt` DATETIME(3) NULL,
    ADD COLUMN `archivedById` VARCHAR(191) NULL,
    ADD COLUMN `archiveReason` VARCHAR(255) NULL,
    ADD COLUMN `repostRequestedAt` DATETIME(3) NULL,
    ADD COLUMN `repostMessage` VARCHAR(500) NULL,
    ADD COLUMN `repostDeclineReason` VARCHAR(255) NULL;
