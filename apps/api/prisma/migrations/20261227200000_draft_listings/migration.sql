-- Drafts can be saved before an area is chosen. Published ads always have one (checked by the API).
-- AlterTable
ALTER TABLE `Listing` MODIFY `areaId` INTEGER NULL;
