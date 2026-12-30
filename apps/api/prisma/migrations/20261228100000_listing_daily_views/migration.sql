-- Visits per ad per day, for the dashboard charts. Listing.viewCount stays the all-time total.
-- CreateTable
CREATE TABLE `ListingDailyView` (
    `listingId` VARCHAR(191) NOT NULL,
    `day` DATE NOT NULL,
    `views` INTEGER NOT NULL DEFAULT 0,

    INDEX `ListingDailyView_day_idx`(`day`),
    PRIMARY KEY (`listingId`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ListingDailyView` ADD CONSTRAINT `ListingDailyView_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `Listing`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
