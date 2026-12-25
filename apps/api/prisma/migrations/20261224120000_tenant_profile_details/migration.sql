-- AlterTable
ALTER TABLE `User` ADD COLUMN `address` VARCHAR(300) NULL,
    ADD COLUMN `emergencyContactName` VARCHAR(100) NULL,
    ADD COLUMN `emergencyContactPhone` VARCHAR(15) NULL,
    ADD COLUMN `emergencyContactRelation` VARCHAR(50) NULL,
    ADD COLUMN `gender` ENUM('MALE', 'FEMALE', 'OTHER') NULL,
    ADD COLUMN `university` VARCHAR(150) NULL;

