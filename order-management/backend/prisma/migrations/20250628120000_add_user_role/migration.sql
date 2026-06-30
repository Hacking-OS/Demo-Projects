-- AlterTable
ALTER TABLE `users` ADD COLUMN `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER';

-- Ensure existing accounts default to USER role (explicit for clarity)
UPDATE `users` SET `role` = 'USER' WHERE `role` IS NULL;
