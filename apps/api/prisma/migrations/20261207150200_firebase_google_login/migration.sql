-- AlterTable
ALTER TABLE `User` ADD COLUMN `firebaseUid` VARCHAR(128) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `User_firebaseUid_key` ON `User`(`firebaseUid`);

