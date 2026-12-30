-- Sublet is no longer offered. Fails (changing nothing) in strict mode if any ad still uses it:
-- change those ads to ROOM first.
-- AlterTable
ALTER TABLE `Listing` MODIFY `type` ENUM('SEAT', 'ROOM', 'FLAT') NOT NULL;
